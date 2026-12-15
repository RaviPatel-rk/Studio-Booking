package com.studiobooking.booking.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Map;

import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.entity.CancelledBy;

/**
 * A booking as the API shows it. Times carry the studio's own offset, like the availability slots do.
 * holdExpiresAt is set only while the booking waits for payment. customerName and ownerName are filled only on the
 * owner and admin lists (see {@link #withNames}); elsewhere they are null.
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
        OffsetDateTime createdAt,
        String customerName,
        String ownerName) {

    public static BookingResponse from(Booking b) {
        ZoneId zone = ZoneId.of(b.getTimezone());
        return new BookingResponse(b.getId(), b.getStudioId(), b.getStudioName(), b.getOwnerId(), b.getCustomerId(),
                at(b.getStartTime(), zone), at(b.getEndTime(), zone), b.getTimezone(), b.getTotalAmount(),
                b.getCurrency(), b.getStatus(), at(b.getHoldExpiresAt(), zone), at(b.getConfirmedAt(), zone),
                at(b.getCancelledAt(), zone), b.getCancelledBy(), b.getCancelReason(), at(b.getCreatedAt(), zone),
                null, null);
    }

    /** The same booking with the display names looked up by user id (a missing name stays null). */
    public BookingResponse withNames(Map<Long, String> names) {
        return new BookingResponse(id, studioId, studioName, ownerId, customerId, startTime, endTime, timezone,
                totalAmount, currency, status, holdExpiresAt, confirmedAt, cancelledAt, cancelledBy, cancelReason,
                createdAt, names.get(customerId), names.get(ownerId));
    }

    private static OffsetDateTime at(Instant instant, ZoneId zone) {
        return instant == null ? null : instant.atZone(zone).toOffsetDateTime();
    }
}
