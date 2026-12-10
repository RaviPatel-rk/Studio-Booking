package com.studiobooking.auth.service;

import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;

import lombok.extern.slf4j.Slf4j;

import com.studiobooking.auth.dto.AuthResponse;
import com.studiobooking.auth.dto.LoginRequest;
import com.studiobooking.auth.dto.OtpVerifyRequest;
import com.studiobooking.auth.dto.PasswordResetRequest;
import com.studiobooking.auth.dto.RegisterRequest;
import com.studiobooking.auth.dto.UserResponse;
import com.studiobooking.auth.entity.RefreshToken;
import com.studiobooking.auth.entity.Role;
import com.studiobooking.auth.entity.RoleName;
import com.studiobooking.auth.entity.User;
import com.studiobooking.auth.entity.UserStatus;
import com.studiobooking.auth.exception.ApiException;
import com.studiobooking.auth.otp.OtpService;
import com.studiobooking.auth.repository.RefreshTokenRepository;
import com.studiobooking.auth.repository.RoleRepository;
import com.studiobooking.auth.repository.UserRepository;
import com.studiobooking.auth.security.TokenService;
import com.studiobooking.auth.util.Hashing;
import com.studiobooking.auth.util.Identifiers;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Methods that can throw ApiException after writing (OTP attempt counter, refresh-token reuse revocation)
 * use noRollbackFor so those writes are kept.
 */
@Slf4j
@Service
public class AuthService {

    private static final String BAD_CREDENTIALS = "Invalid credentials";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;
    private final OtpService otpService;
    /** Compared against when the user does not exist, so a missing account takes as long as a wrong password. */
    private final String dummyHash;

    public AuthService(UserRepository userRepository, RoleRepository roleRepository,
                       RefreshTokenRepository refreshTokenRepository, PasswordEncoder passwordEncoder,
                       TokenService tokenService, OtpService otpService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.otpService = otpService;
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        log.info("AuthService: registering new user - name='{}', email='{}', phone='{}'",
                request.name(), request.email(), request.phone());
        String email = Identifiers.normalizeEmail(request.email());
        String phone = Identifiers.normalizePhone(request.phone());
        if (email != null && userRepository.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (userRepository.existsByPhone(phone)) {
            throw new ApiException(HttpStatus.CONFLICT, "Phone is already registered");
        }

        Set<RoleName> wanted = EnumSet.of(RoleName.CUSTOMER);
        if (request.registerAsOwner()) {
            wanted.add(RoleName.OWNER);
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        wanted.forEach(name -> user.getRoles().add(findRole(name)));
        User saved = userRepository.save(user);
        log.info("AuthService: user registered successfully - userId={}, roles={}", saved.getId(), wanted);

        return tokenService.issue(saved);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        log.info("AuthService: login attempt for identifier='{}'", request.identifier());
        User user = userRepository.findByEmail(Identifiers.normalize(request.identifier()))
                .or(() -> userRepository.findByPhone(Identifiers.normalize(request.identifier())))
                .orElse(null);

        String hash = user != null && user.getPasswordHash() != null ? user.getPasswordHash() : dummyHash;
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !passwordMatches) {
            log.warn("AuthService: login failed (invalid credentials) for identifier='{}'", request.identifier());
            throw new ApiException(HttpStatus.UNAUTHORIZED, BAD_CREDENTIALS);
        }
        requireActive(user);
        log.info("AuthService: login successful - userId={}, name='{}'", user.getId(), user.getName());
        return tokenService.issue(user);
    }

    /**
     * Rotates the refresh token. Presenting a token that was already used or revoked means it may have
     * been stolen, so every session of that user is revoked.
     */
    @Transactional(noRollbackFor = ApiException.class)
    public AuthResponse refresh(String rawRefreshToken) {
        RefreshToken stored = refreshTokenRepository.findByTokenHash(Hashing.sha256Hex(rawRefreshToken))
                .orElseThrow(() -> {
                    log.warn("AuthService: refresh failed - raw refresh token hash not found in DB");
                    return new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
                });

        if (stored.isRevoked()) {
            log.warn("AuthService: Reused refresh token detected! Revoking all sessions/tokens for userId={}", stored.getUserId());
            refreshTokenRepository.revokeAllForUser(stored.getUserId());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
        }
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            log.warn("AuthService: refresh token expired for userId={}", stored.getUserId());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token expired");
        }

        User user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));
        requireActive(user);

        stored.setRevoked(true);
        log.info("AuthService: refresh successful, rotated token for userId={}", user.getId());
        return tokenService.issue(user);
    }

    /** Idempotent: an unknown or already revoked token is not an error. */
    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokenRepository.findByTokenHash(Hashing.sha256Hex(rawRefreshToken))
                .ifPresent(token -> {
                    log.info("AuthService: logging out user - userId={}", token.getUserId());
                    token.setRevoked(true);
                });
    }

    /** Sends a code only if the account exists; the caller always gets the same answer. */
    @Transactional
    public void sendOtp(String target) {
        String normalized = Identifiers.normalize(target);
        boolean known = Identifiers.isEmail(normalized)
                ? userRepository.existsByEmail(normalized)
                : userRepository.existsByPhone(normalized);
        log.info("AuthService: request to send OTP for '{}' (exists={})", target, known);
        if (known) {
            otpService.issue(normalized);
        }
    }

    @Transactional(noRollbackFor = ApiException.class)
    public UserResponse verifyOtp(OtpVerifyRequest request) {
        String target = Identifiers.normalize(request.target());
        log.info("AuthService: verifying OTP for '{}'", target);
        otpService.verifyAndConsume(target, request.code());
        User user = findByTarget(target);
        markVerified(user, target);
        log.info("AuthService: OTP verified successfully - userId={}, target='{}'", user.getId(), target);
        return UserResponse.from(user);
    }

    /** Proving ownership of the email/phone with the code also marks it verified. All sessions are revoked. */
    @Transactional(noRollbackFor = ApiException.class)
    public void resetPassword(PasswordResetRequest request) {
        String target = Identifiers.normalize(request.target());
        log.info("AuthService: resetting password for '{}'", target);
        otpService.verifyAndConsume(target, request.code());
        User user = findByTarget(target);
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        markVerified(user, target);
        refreshTokenRepository.revokeAllForUser(user.getId());
        log.info("AuthService: password reset and sessions revoked successfully for userId={}", user.getId());
    }

    private User findByTarget(String target) {
        return (Identifiers.isEmail(target) ? userRepository.findByEmail(target) : userRepository.findByPhone(target))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid or expired code"));
    }

    private void markVerified(User user, String target) {
        if (Identifiers.isEmail(target)) {
            user.setEmailVerified(true);
        } else {
            user.setPhoneVerified(true);
        }
    }

    private void requireActive(User user) {
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account is blocked");
        }
    }

    private Role findRole(RoleName name) {
        return roleRepository.findByRoleName(name)
                .orElseThrow(() -> new IllegalStateException("Role " + name + " is missing, check the Flyway migration"));
    }
}
