package com.studiobooking.payment.controller;

import com.studiobooking.payment.dto.CreateOrderRequest;
import com.studiobooking.payment.dto.PaymentResponse;
import com.studiobooking.payment.security.CallerContext;
import com.studiobooking.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Customer-facing payment endpoints (all under /api/v1/payments).
 * Authentication is enforced by the api-gateway (JWT); X-User-Id is set by IdentityHeaderFilter.
 */
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * Pay for a booking.
     * Current behaviour (no Razorpay): confirms the booking immediately and returns the payment record.
     * Future behaviour (Razorpay): creates a Razorpay order and returns the order id for browser checkout.
     * POST /api/v1/payments/pay
     */
    @PostMapping("/pay")
    public ResponseEntity<PaymentResponse> pay(
            @RequestHeader("X-User-Id") String userId,
            @Valid @RequestBody CreateOrderRequest request) {
        Long customerId = CallerContext.userId(userId);
        return ResponseEntity.ok(paymentService.pay(customerId, request));
    }

    /**
     * Get a specific payment by id. The customer can only see their own payments.
     * GET /api/v1/payments/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> get(
            @RequestHeader("X-User-Id") String userId,
            @PathVariable Long id) {
        Long customerId = CallerContext.userId(userId);
        return ResponseEntity.ok(paymentService.getForCustomer(id, customerId));
    }
}
