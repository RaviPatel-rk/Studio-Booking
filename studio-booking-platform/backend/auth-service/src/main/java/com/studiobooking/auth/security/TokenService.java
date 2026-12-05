package com.studiobooking.auth.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

import com.studiobooking.auth.dto.AuthResponse;
import com.studiobooking.auth.dto.UserResponse;
import com.studiobooking.auth.entity.RefreshToken;
import com.studiobooking.auth.entity.User;
import com.studiobooking.auth.repository.RefreshTokenRepository;
import com.studiobooking.auth.util.Hashing;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;

/** Creates an access token plus a new refresh token. Call inside a transaction. */
@Service
public class TokenService {

    private final JwtService jwtService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final Duration refreshTokenTtl;
    private final SecureRandom random = new SecureRandom();

    public TokenService(JwtService jwtService, RefreshTokenRepository refreshTokenRepository,
                        @Value("${app.jwt.refresh-token-ttl-days:30}") long refreshTokenTtlDays) {
        this.jwtService = jwtService;
        this.refreshTokenRepository = refreshTokenRepository;
        this.refreshTokenTtl = Duration.ofDays(refreshTokenTtlDays);
    }

    public AuthResponse issue(User user) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String rawRefreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        refreshTokenRepository.save(new RefreshToken(user.getId(), Hashing.sha256Hex(rawRefreshToken),
                Instant.now().plus(refreshTokenTtl)));

        return new AuthResponse(jwtService.createAccessToken(user), rawRefreshToken, "Bearer",
                jwtService.accessTokenTtlSeconds(), UserResponse.from(user));
    }
}
