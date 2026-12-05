package com.studiobooking.booking.dto;

import java.time.OffsetDateTime;

import jakarta.validation.constraints.NotNull;

/** Times are ISO with an offset, for example 2026-12-05T10:00:00+05:30. */
public record CreateHoldRequest(
        @NotNull Long studioId,
        @NotNull OffsetDateTime startTime,
        @NotNull OffsetDateTime endTime) {
}
