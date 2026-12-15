package com.studiobooking.booking.dto;

import java.time.Instant;

import com.studiobooking.booking.entity.Notification;

public record NotificationResponse(
        Long id,
        String type,
        String title,
        String message,
        Long bookingId,
        boolean read,
        Instant createdAt) {

    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getMessage(), n.getBookingId(),
                n.getReadAt() != null, n.getCreatedAt());
    }
}
