package com.studiobooking.payment.dto;

import java.math.BigDecimal;
import java.time.Instant;

import com.studiobooking.payment.entity.Payment;
import com.studiobooking.payment.entity.PaymentStatus;

/**
 * What the API returns for a payment record.
 */
public record PaymentResponse(
        Long id,
        Long bookingId,
        Long studioId,
        Long customerId,
        Long ownerId,
        String razorpayOrderId,
        String razorpayPaymentId,
        BigDecimal amount,
        BigDecimal commissionAmount,
        BigDecimal ownerPayout,
        String currency,
        PaymentStatus status,
        BigDecimal refundAmount,
        String refundReason,
        Instant refundedAt,
        String razorpayRefundId,
        Instant payoutAt,
        String failureReason,
        Instant createdAt,
        Instant updatedAt
) {

    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(
                p.getId(), p.getBookingId(), p.getStudioId(), p.getCustomerId(), p.getOwnerId(),
                p.getRazorpayOrderId(), p.getRazorpayPaymentId(),
                p.getAmount(), p.getCommissionAmount(), p.getOwnerPayout(),
                p.getCurrency(), p.getStatus(),
                p.getRefundAmount(), p.getRefundReason(), p.getRefundedAt(),
                p.getRazorpayRefundId(), p.getPayoutAt(),
                p.getFailureReason(), p.getCreatedAt(), p.getUpdatedAt());
    }
}
