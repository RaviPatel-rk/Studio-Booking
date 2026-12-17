package com.studiobooking.payment.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Platform admin report (GET /admin/reports/summary).
 */
public record AdminReportResponse(
        String from,
        String to,
        BigDecimal totalRevenue,        // sum of all captured amounts
        BigDecimal totalCommission,     // sum of commission_amount
        BigDecimal totalOwnerPayouts,   // sum of owner_payout
        long totalPayments,
        long capturedPayments,
        long refundedPayments,
        List<PaymentResponse> payments  // paged list
) {}
