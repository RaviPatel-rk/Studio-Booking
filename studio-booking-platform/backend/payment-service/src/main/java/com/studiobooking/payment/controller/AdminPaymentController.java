package com.studiobooking.payment.controller;

import com.studiobooking.payment.dto.PageResponse;
import com.studiobooking.payment.dto.PaymentResponse;
import com.studiobooking.payment.dto.RefundRequest;
import com.studiobooking.payment.entity.PaymentStatus;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin payment endpoints (all under /api/v1/admin/payments).
 * Also handles POST /api/v1/payments/{id}/refund (admin-only via gateway rule).
 */
@RestController
public class AdminPaymentController {

    private final PaymentService paymentService;

    public AdminPaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * List all payments with optional status filter.
     * GET /api/v1/admin/payments
     */
    @GetMapping("/api/v1/admin/payments")
    public ResponseEntity<PageResponse<PaymentResponse>> list(
            @RequestHeader("X-User-Roles") String rolesHeader,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(rolesHeader);
        return ResponseEntity.ok(paymentService.listForAdmin(status, page, size));
    }

    /**
     * Get one payment by id.
     * GET /api/v1/admin/payments/{id}
     */
    @GetMapping("/api/v1/admin/payments/{id}")
    public ResponseEntity<PaymentResponse> get(
            @RequestHeader("X-User-Roles") String rolesHeader,
            @PathVariable Long id) {
        CallerContext.requireAdmin(rolesHeader);
        return ResponseEntity.ok(paymentService.getForAdmin(id));
    }

    /**
     * Refund a captured payment. ADMIN only.
     * The gateway has a specific rule: POST /api/v1/payments/{id}/refund requires ADMIN.
     * POST /api/v1/payments/{id}/refund
     */
    @PostMapping("/api/v1/payments/{id}/refund")
    public ResponseEntity<PaymentResponse> refund(
            @RequestHeader("X-User-Roles") String rolesHeader,
            @PathVariable Long id,
            @Valid @RequestBody RefundRequest request) {
        CallerContext.requireAdmin(rolesHeader);
        return ResponseEntity.ok(paymentService.refund(id, request));
    }

    /**
     * Platform revenue and commission report for a date range.
     * GET /api/v1/admin/reports/payments
     */
    @GetMapping("/api/v1/admin/reports/payments")
    public ResponseEntity<com.studiobooking.payment.dto.AdminReportResponse> report(
            @RequestHeader("X-User-Roles") String rolesHeader,
            @RequestParam(defaultValue = "2020-01-01T00:00:00Z") String from,
            @RequestParam(defaultValue = "") String to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(rolesHeader);
        java.time.Instant fromInstant = java.time.Instant.parse(from);
        java.time.Instant toInstant = to.isBlank() ? java.time.Instant.now() : java.time.Instant.parse(to);
        return ResponseEntity.ok(paymentService.report(fromInstant, toInstant, page, size));
    }
}
