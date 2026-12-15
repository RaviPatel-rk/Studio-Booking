package com.studiobooking.booking.dto;

import java.math.BigDecimal;

/**
 * What cancelling would refund under the platform policy (PDF): more than 48 hours before the start 100%,
 * 24 to 48 hours 50%, under 24 hours 0%; a cancellation by the owner or an admin is always 100%.
 * Informational until payment-service exists: nothing is refunded automatically yet.
 */
public record CancellationPreview(
        long hoursUntilStart,
        int refundPercent,
        BigDecimal refundAmount,
        String currency,
        String policy) {
}
