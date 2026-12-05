package com.studiobooking.auth.security;

import java.util.Arrays;

import com.studiobooking.auth.exception.ApiException;
import org.springframework.http.HttpStatus;

/**
 * Reads the identity the api-gateway puts on every request (X-User-Id, X-User-Roles).
 * The gateway removes client-sent values first, so these headers are trustworthy only
 * when this service is reachable through the gateway alone.
 */
public final class CallerContext {

    private CallerContext() {
    }

    public static Long userId(String userIdHeader) {
        if (userIdHeader == null || userIdHeader.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        try {
            return Long.valueOf(userIdHeader.trim());
        } catch (NumberFormatException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
    }

    /** Second line of defence behind the gateway's /api/v1/admin/** rule. */
    public static void requireAdmin(String rolesHeader) {
        boolean admin = rolesHeader != null && Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .anyMatch("ADMIN"::equals);
        if (!admin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin role required");
        }
    }
}
