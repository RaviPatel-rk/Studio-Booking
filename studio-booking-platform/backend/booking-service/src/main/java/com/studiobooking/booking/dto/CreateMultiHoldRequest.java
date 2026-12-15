package com.studiobooking.booking.dto;

import java.time.OffsetDateTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Several slots of one studio held in one call: all of them are held, or none. Times are ISO with an offset. */
public record CreateMultiHoldRequest(
        @NotNull Long studioId,
        @NotEmpty @Size(max = 10) List<@Valid @NotNull Slot> slots) {

    public record Slot(@NotNull OffsetDateTime startTime, @NotNull OffsetDateTime endTime) {
    }
}
