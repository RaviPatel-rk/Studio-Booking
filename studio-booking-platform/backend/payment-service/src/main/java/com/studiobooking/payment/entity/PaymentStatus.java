package com.studiobooking.payment.entity;

/**
 * Lifecycle of a payment:
 * <ul>
 * <li>CREATED  – the payment row is created when the customer requests a Razorpay order.</li>
 * <li>PENDING  – the Razorpay order has been created and returned to the browser; the browser checkout begins.</li>
 * <li>CAPTURED – the Razorpay webhook has arrived and the HMAC signature has been verified. The booking is confirmed.</li>
 * <li>REFUNDED – the payment was refunded after a confirmed booking was cancelled.</li>
 * <li>FAILED   – Razorpay reported a failure or the order expired without payment.</li>
 * </ul>
 */
public enum PaymentStatus {
    CREATED,
    PENDING,
    CAPTURED,
    REFUNDED,
    FAILED;

    public boolean isTerminal() {
        return this == CAPTURED || this == REFUNDED || this == FAILED;
    }

    public boolean isRefundable() {
        return this == CAPTURED;
    }
}
