package com.studiobooking.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PasswordResetRequest(
        @NotBlank String target,
        @NotBlank @Pattern(regexp = "^[0-9]{6}$", message = "must be 6 digits") String code,
        @NotBlank @Size(min = 8, max = 72, message = "must be 8-72 characters") String newPassword) {
}
