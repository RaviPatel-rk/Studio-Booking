package com.studiobooking.studio.dto;

import com.studiobooking.studio.entity.CategoryStatus;
import jakarta.validation.constraints.NotNull;

public record CategoryStatusRequest(@NotNull CategoryStatus status) {
}
