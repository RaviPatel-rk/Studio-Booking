package com.studiobooking.studio.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Local date and time on the studio's own clock, for example 2026-12-05T10:00:00 (no offset). */
public record BlockedSlotRequest(
        @NotNull LocalDateTime startTime,
        @NotNull LocalDateTime endTime,
        @Size(max = 500) String reason) {
}
