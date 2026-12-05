package com.studiobooking.studio.dto;

import java.math.BigDecimal;

/**
 * What booking-service needs to create a booking: the studio's identity and settings plus the price of exactly
 * the requested period. Only returned when the studio is published and approved, and the period is a valid slot.
 */
public record BookingQuote(
        Long studioId,
        String studioName,
        Long ownerId,
        String timezone,
        int bufferMinutes,
        String currency,
        BigDecimal price) {
}
