package com.studiobooking.booking.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.studiobooking.booking.entity.BookingStatus;

/**
 * A receipt for a confirmed or completed booking. Amounts are INR rupees. It is built from the booking, so it needs
 * no payment data; the payment reference will be added when payment-service exists.
 */
public record InvoiceResponse(
        String invoiceNumber,
        OffsetDateTime issuedAt,
        Long bookingId,
        String studioName,
        String customerName,
        String ownerName,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        long durationMinutes,
        String timezone,
        BigDecimal totalAmount,
        String currency,
        BookingStatus status) {
}
