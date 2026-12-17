package com.studiobooking.payment.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Request body for POST /payments/create-order.
 * The customer calls this after the booking is in HOLD/PENDING_PAYMENT status.
 */
public record CreateOrderRequest(
        @NotNull @Positive Long bookingId
) {}
