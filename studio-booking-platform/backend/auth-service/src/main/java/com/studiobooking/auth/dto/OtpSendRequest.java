package com.studiobooking.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** {@code target} is the email or the phone number the code is sent to. */
public record OtpSendRequest(@NotBlank String target) {
}
