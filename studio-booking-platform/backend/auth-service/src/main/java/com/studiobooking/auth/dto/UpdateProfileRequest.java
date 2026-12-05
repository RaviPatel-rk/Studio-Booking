package com.studiobooking.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Name and phone are required. A null email means "leave the email unchanged".
 * Changing the email or phone clears its verified flag.
 */
public record UpdateProfileRequest(
        @NotBlank @Size(max = 150) String name,
        @Email @Size(max = 255) String email,
        @NotBlank @Pattern(regexp = "^\\+?[0-9]{10,15}$", message = "must be 10-15 digits with an optional leading +") String phone) {
}
