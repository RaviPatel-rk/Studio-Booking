package com.studiobooking.booking.dto;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import com.studiobooking.booking.entity.Notification;
import com.studiobooking.booking.entity.NotificationType;

/** One bell item as the API shows it. Times are UTC-based ISO strings; the client renders "2h ago" from createdAt. */
public record NotificationResponse(
        Long id,
        NotificationType type,
        String title,
        String body,
        Long bookingId,
        boolean read,
        OffsetDateTime createdAt) {

    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getBody(), n.getBookingId(),
                n.isRead(), n.getCreatedAt().atOffset(ZoneOffset.UTC));
    }
}
