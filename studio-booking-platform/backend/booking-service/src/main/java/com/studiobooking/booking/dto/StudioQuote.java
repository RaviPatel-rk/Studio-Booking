package com.studiobooking.booking.dto;

import java.math.BigDecimal;

/** The reply of studio-service's internal quote endpoint (the same shape as its BookingQuote record). */
public record StudioQuote(
        Long studioId,
        String studioName,
        Long ownerId,
        String timezone,
        int bufferMinutes,
        String currency,
        BigDecimal price) {
}
