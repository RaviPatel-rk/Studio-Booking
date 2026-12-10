package com.studiobooking.auth.service;

import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

import lombok.extern.slf4j.Slf4j;

import com.studiobooking.auth.dto.PageResponse;
import com.studiobooking.auth.dto.UpdateProfileRequest;
import com.studiobooking.auth.dto.UserResponse;
import com.studiobooking.auth.entity.RoleName;
import com.studiobooking.auth.entity.User;
import com.studiobooking.auth.entity.UserStatus;
import com.studiobooking.auth.exception.ApiException;
import com.studiobooking.auth.repository.RefreshTokenRepository;
import com.studiobooking.auth.repository.RoleRepository;
import com.studiobooking.auth.repository.UserRepository;
import com.studiobooking.auth.util.Identifiers;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class UserService {

    private static final int MAX_PAGE_SIZE = 100;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    public UserService(UserRepository userRepository, RoleRepository roleRepository,
                       RefreshTokenRepository refreshTokenRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(Long userId) {
        return UserResponse.from(find(userId));
    }

    /** Changing the email or phone clears its verified flag until the new value is verified with an OTP. */
    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        log.info("UserService: updateProfile initiated for userId={}", userId);
        User user = find(userId);

        String newEmail = Identifiers.normalizeEmail(request.email());
        if (newEmail != null && !newEmail.equals(user.getEmail())) {
            if (userRepository.existsByEmail(newEmail)) {
                throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
            }
            user.setEmail(newEmail);
            user.setEmailVerified(false);
        }

        String newPhone = Identifiers.normalizePhone(request.phone());
        if (!newPhone.equals(user.getPhone())) {
            if (userRepository.existsByPhone(newPhone)) {
                throw new ApiException(HttpStatus.CONFLICT, "Phone is already registered");
            }
            user.setPhone(newPhone);
            user.setPhoneVerified(false);
        }

        user.setName(request.name().trim());
        log.info("UserService: profile updated successfully for userId={}", userId);
        return UserResponse.from(user);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> list(UserStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> result = status == null ? userRepository.findAll(pageable)
                : userRepository.findByStatus(status, pageable);
        return PageResponse.from(result, UserResponse::from);
    }

    @Transactional(readOnly = true)
    public UserResponse get(Long userId) {
        return UserResponse.from(find(userId));
    }

    /** Blocking also revokes every refresh token. Existing access tokens stay valid until they expire. */
    @Transactional
    public UserResponse updateStatus(Long adminId, Long userId, UserStatus status) {
        log.info("UserService: adminId={} updating status of userId={} to {}", adminId, userId, status);
        if (adminId.equals(userId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot change your own status");
        }
        User user = find(userId);
        user.setStatus(status);
        if (status == UserStatus.BLOCKED) {
            log.info("UserService: userId={} is BLOCKED. Revoking all their sessions/tokens.", userId);
            refreshTokenRepository.revokeAllForUser(userId);
        }
        log.info("UserService: user status updated successfully - userId={}, status={}", userId, status);
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateRoles(Long adminId, Long userId, Set<RoleName> roles) {
        log.info("UserService: adminId={} replacing roles of userId={} with {}", adminId, userId, roles);
        if (adminId.equals(userId) && !roles.contains(RoleName.ADMIN)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot remove your own ADMIN role");
        }
        User user = find(userId);
        Set<RoleName> unique = new HashSet<>(roles);
        user.setRoles(unique.stream()
                .map(name -> roleRepository.findByRoleName(name)
                        .orElseThrow(() -> new IllegalStateException("Role " + name + " is missing")))
                .collect(Collectors.toSet()));
        log.info("UserService: roles replaced successfully - userId={}, roles={}", userId, roles);
        return UserResponse.from(user);
    }

    private User find(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }
}
