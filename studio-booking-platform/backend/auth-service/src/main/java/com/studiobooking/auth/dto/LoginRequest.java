package com.studiobooking.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** {@code identifier} is the email or the phone number. */
public record LoginRequest(@NotBlank String identifier, @NotBlank String password) {
}
