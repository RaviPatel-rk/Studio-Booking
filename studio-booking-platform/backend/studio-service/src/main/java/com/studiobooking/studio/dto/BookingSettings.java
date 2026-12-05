package com.studiobooking.studio.dto;

import com.studiobooking.studio.entity.Studio;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * Booking rules of one studio (PDF 3.3). Used for request and response.
 * A booking starts on a slot start (every slotIntervalMinutes), lasts a multiple of slotIntervalMinutes
 * and at least minDurationMinutes. bufferMinutes is the gap kept around other bookings; the booking
 * service will apply it when it exists.
 */
public record BookingSettings(
        @Min(15) @Max(240) int slotIntervalMinutes,
        @Min(15) @Max(1440) int minDurationMinutes,
        @Min(0) @Max(240) int bufferMinutes) {

    public static BookingSettings from(Studio studio) {
        return new BookingSettings(studio.getSlotIntervalMinutes(), studio.getMinDurationMinutes(),
                studio.getBufferMinutes());
    }
}
