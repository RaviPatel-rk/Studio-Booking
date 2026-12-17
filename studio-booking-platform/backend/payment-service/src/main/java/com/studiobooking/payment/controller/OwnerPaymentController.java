package com.studiobooking.payment.controller;

import com.studiobooking.payment.dto.EarningsResponse;
import com.studiobooking.payment.dto.PageResponse;
import com.studiobooking.payment.dto.PaymentResponse;
import com.studiobooking.payment.security.CallerContext;
import com.studiobooking.payment.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Owner-facing earnings and payout endpoints.
 * Routes are matched by the api-gateway's /api/v1/owner/** rule (requires OWNER role in JWT).
 */
@RestController
public class OwnerPaymentController {

    private final PaymentService paymentService;

    public OwnerPaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * Owner earnings summary: total, pending payout and recent payments.
     * GET /api/v1/owner/earnings
     */
    @GetMapping("/api/v1/owner/earnings")
    public ResponseEntity<EarningsResponse> earnings(
            @RequestHeader("X-User-Id") String userId,
            @RequestHeader("X-User-Roles") String rolesHeader,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Long ownerId = CallerContext.requireOwner(userId, rolesHeader);
        return ResponseEntity.ok(paymentService.earnings(ownerId, page, size));
    }

    /**
     * Owner payout history (all captured payments for their studios, paged).
     * GET /api/v1/owner/payouts
     */
    @GetMapping("/api/v1/owner/payouts")
    public ResponseEntity<PageResponse<PaymentResponse>> payouts(
            @RequestHeader("X-User-Id") String userId,
            @RequestHeader("X-User-Roles") String rolesHeader,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Long ownerId = CallerContext.requireOwner(userId, rolesHeader);
        return ResponseEntity.ok(paymentService.payouts(ownerId, page, size));
    }
}
