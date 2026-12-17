package com.studiobooking.payment.dto;

/**
 * The Razorpay order returned to the browser so it can open the checkout modal.
 */
public record OrderResponse(
        Long paymentId,         // our internal payment row id
        String razorpayOrderId, // pass to Razorpay checkout as options.order_id
        String currency,
        long amountPaise        // Razorpay works in paise (rupees × 100)
) {}
