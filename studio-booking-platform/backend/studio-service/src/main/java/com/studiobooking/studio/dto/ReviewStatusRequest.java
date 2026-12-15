package com.studiobooking.studio.dto;

import com.studiobooking.studio.entity.ReviewStatus;
import jakarta.validation.constraints.NotNull;

public record ReviewStatusRequest(@NotNull ReviewStatus status) {
}
