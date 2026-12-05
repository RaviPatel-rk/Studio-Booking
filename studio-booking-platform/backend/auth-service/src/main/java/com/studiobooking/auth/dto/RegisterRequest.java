package com.studiobooking.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Phone is mandatory (the users table requires it), email is optional.
 * {@code registerAsOwner} gives the account the OWNER role in addition to CUSTOMER.
 */
public record RegisterRequest(
        @NotBlank @Size(max = 150) String name,
        @Email @Size(max = 255) String email,
        @NotBlank @Pattern(regexp = "^\\+?[0-9]{10,15}$", message = "must be 10-15 digits with an optional leading +") String phone,
        @NotBlank @Size(min = 8, max = 72, message = "must be 8-72 characters") String password,
        boolean registerAsOwner) {
}
