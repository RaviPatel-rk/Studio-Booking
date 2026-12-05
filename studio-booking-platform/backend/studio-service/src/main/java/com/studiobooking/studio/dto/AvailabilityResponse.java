package com.studiobooking.studio.dto;

import java.time.LocalDate;
import java.util.List;

/** The free slots of one studio on one day, for one booking length. */
public record AvailabilityResponse(
        LocalDate date,
        String timezone,
        String currency,
        int durationMinutes,
        int slotIntervalMinutes,
        List<SlotResponse> slots) {
}
