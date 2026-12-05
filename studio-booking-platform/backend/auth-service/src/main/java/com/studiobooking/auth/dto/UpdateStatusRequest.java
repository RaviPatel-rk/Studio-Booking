package com.studiobooking.auth.dto;

import com.studiobooking.auth.entity.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(@NotNull UserStatus status) {
}
