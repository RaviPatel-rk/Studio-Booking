package com.studiobooking.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

/**
 * Request body for POST /payments/{id}/refund (ADMIN only).
 * amount is optional: if omitted the full payment amount is refunded.
 */
public record RefundRequest(
        @Positive BigDecimal amount,     // null = full refund
        @NotBlank String reason
) {}
