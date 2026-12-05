package com.studiobooking.auth.dto;

import java.time.Instant;
import java.util.List;

import com.studiobooking.auth.entity.User;
import com.studiobooking.auth.entity.UserStatus;

public record UserResponse(
        Long id,
        String name,
        String email,
        String phone,
        UserStatus status,
        boolean emailVerified,
        boolean phoneVerified,
        List<String> roles,
        Instant createdAt) {

    public static UserResponse from(User user) {
        List<String> roles = user.getRoles().stream()
                .map(role -> role.getRoleName().name())
                .sorted()
                .toList();
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getPhone(), user.getStatus(),
                user.isEmailVerified(), user.isPhoneVerified(), roles, user.getCreatedAt());
    }
}
