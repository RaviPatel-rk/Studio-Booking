package com.studiobooking.booking.dto;

import java.math.BigDecimal;

/**
 * Numbers for the owner dashboard. earnings is the total of CONFIRMED and COMPLETED bookings in INR: it is the booked
 * value, not a payout (payment-service owns money movement).
 */
public record OwnerDashboard(
        long upcomingConfirmed,
        long awaitingPayment,
        long completed,
        long cancelled,
        BigDecimal earnings) {
}
