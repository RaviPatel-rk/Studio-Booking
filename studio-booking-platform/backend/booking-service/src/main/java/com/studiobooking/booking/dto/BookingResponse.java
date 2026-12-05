package com.studiobooking.booking.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;

import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.entity.CancelledBy;

/**
 * A booking as the API shows it. Times carry the studio's own offset, like the availability slots do.
 * holdExpiresAt is set only while the booking waits for payment.
 */
public record BookingResponse(
        Long id,
        Long studioId,
        String studioName,
        Long ownerId,
        Long customerId,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        String timezone,
        BigDecimal totalAmount,
        String currency,
        BookingStatus status,
        OffsetDateTime holdExpiresAt,
        OffsetDateTime confirmedAt,
        OffsetDateTime cancelledAt,
        CancelledBy cancelledBy,
        String cancelReason,
        OffsetDateTime createdAt) {

    public static BookingResponse from(Booking b) {
        ZoneId zone = ZoneId.of(b.getTimezone());
        return new BookingResponse(b.getId(), b.getStudioId(), b.getStudioName(), b.getOwnerId(), b.getCustomerId(),
                at(b.getStartTime(), zone), at(b.getEndTime(), zone), b.getTimezone(), b.getTotalAmount(),
                b.getCurrency(), b.getStatus(), at(b.getHoldExpiresAt(), zone), at(b.getConfirmedAt(), zone),
                at(b.getCancelledAt(), zone), b.getCancelledBy(), b.getCancelReason(), at(b.getCreatedAt(), zone));
    }

    private static OffsetDateTime at(Instant instant, ZoneId zone) {
        return instant == null ? null : instant.atZone(zone).toOffsetDateTime();
    }
}
