package com.studiobooking.studio.security;

import java.util.Arrays;

import com.studiobooking.studio.exception.ApiException;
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

    /** Second line of defence behind the gateway's /api/v1/owner/** rule. Returns the owner's user id. */
    public static Long requireOwner(String userIdHeader, String rolesHeader) {
        Long userId = userId(userIdHeader);
        requireRole(rolesHeader, "OWNER");
        return userId;
    }

    /** Second line of defence behind the gateway's /api/v1/admin/** rule. */
    public static void requireAdmin(String rolesHeader) {
        requireRole(rolesHeader, "ADMIN");
    }

    private static void requireRole(String rolesHeader, String role) {
        boolean present = rolesHeader != null && Arrays.stream(rolesHeader.split(","))
                .map(String::trim)
                .anyMatch(role::equals);
        if (!present) {
            throw new ApiException(HttpStatus.FORBIDDEN, role + " role required");
        }
    }
}
