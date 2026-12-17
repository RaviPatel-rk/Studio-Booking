package com.studiobooking.payment.entity;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One payment attempt for one booking. A booking has at most one payment row
 * (enforced by the UNIQUE constraint on booking_id in the migration).
 *
 * <p>Amounts are INR rupees. Razorpay requires paise; {@link com.studiobooking.payment.service.PaymentService}
 * converts before every Razorpay call.</p>
 */
@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long bookingId;

    @Column(nullable = false)
    private Long studioId;

    @Column(nullable = false)
    private Long customerId;

    @Column(nullable = false)
    private Long ownerId;

    // ---- Razorpay identifiers ----
    private String razorpayOrderId;
    private String razorpayPaymentId;
    private String razorpaySignature;

    // ---- Amounts (INR rupees) ----
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, precision = 5, scale = 4)
    private BigDecimal commissionRate;

    @Column(precision = 12, scale = 2)
    private BigDecimal commissionAmount;

    @Column(precision = 12, scale = 2)
    private BigDecimal ownerPayout;

    @Column(nullable = false, length = 3)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PaymentStatus status;

    // ---- Refund fields ----
    @Column(precision = 12, scale = 2)
    private BigDecimal refundAmount;

    @Column(columnDefinition = "TEXT")
    private String refundReason;

    private Instant refundedAt;
    private String razorpayRefundId;

    // ---- Payout ----
    private Instant payoutAt;

    // ---- Other ----
    @Column(columnDefinition = "TEXT")
    private String failureReason;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    // ---- Factory ----

    /**
     * Creates the payment row when the customer requests an order. Status starts at CREATED.
     */
    public static Payment create(Long bookingId, Long studioId, Long customerId, Long ownerId,
                                 BigDecimal amount, String currency, BigDecimal commissionRate) {
        Payment p = new Payment();
        p.bookingId = bookingId;
        p.studioId = studioId;
        p.customerId = customerId;
        p.ownerId = ownerId;
        p.amount = amount;
        p.currency = currency;
        p.commissionRate = commissionRate;
        p.status = PaymentStatus.CREATED;
        Instant now = Instant.now();
        p.createdAt = now;
        p.updatedAt = now;
        return p;
    }

    // ---- Transitions ----

    /** Razorpay order has been created; return the order id to the browser. */
    public void markPending(String razorpayOrderId) {
        this.razorpayOrderId = razorpayOrderId;
        this.status = PaymentStatus.PENDING;
        this.updatedAt = Instant.now();
    }

    /** Webhook verified: the payment is captured. Compute commission and owner payout. */
    public void capture(String razorpayPaymentId, String razorpaySignature) {
        this.razorpayPaymentId = razorpayPaymentId;
        this.razorpaySignature = razorpaySignature;
        this.status = PaymentStatus.CAPTURED;
        this.commissionAmount = amount.multiply(commissionRate)
                .setScale(2, java.math.RoundingMode.HALF_UP);
        this.ownerPayout = amount.subtract(commissionAmount);
        this.updatedAt = Instant.now();
    }

    /** Mark payment failed (Razorpay failure event or manual admin action). */
    public void fail(String reason) {
        this.status = PaymentStatus.FAILED;
        this.failureReason = reason;
        this.updatedAt = Instant.now();
    }

    /** Issue a refund. The razorpayRefundId is populated once Razorpay confirms it. */
    public void refund(BigDecimal refundAmt, String reason, String razorpayRefundId) {
        this.refundAmount = refundAmt;
        this.refundReason = reason;
        this.razorpayRefundId = razorpayRefundId;
        this.refundedAt = Instant.now();
        this.status = PaymentStatus.REFUNDED;
        this.updatedAt = Instant.now();
    }

    /** Record that the owner payout was disbursed. */
    public void markPaidOut() {
        this.payoutAt = Instant.now();
        this.updatedAt = Instant.now();
    }
}
