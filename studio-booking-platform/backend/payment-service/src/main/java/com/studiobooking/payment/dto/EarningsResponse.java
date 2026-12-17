package com.studiobooking.payment.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Owner earnings summary and transaction list (GET /owner/earnings).
 */
public record EarningsResponse(
        BigDecimal totalEarnings,       // sum of all captured owner_payout
        BigDecimal pendingPayout,       // captured but payout_at is null
        BigDecimal paidOut,             // payout_at is set
        String currency,
        List<PaymentResponse> recent    // most recent captures, paged
) {}
