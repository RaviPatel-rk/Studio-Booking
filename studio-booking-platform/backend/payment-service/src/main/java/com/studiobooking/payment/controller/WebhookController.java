package com.studiobooking.payment.controller;

import com.studiobooking.payment.service.PaymentService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Razorpay webhook endpoint.
 *
 * <p>The api-gateway allows {@code POST /api/v1/payments/webhooks/razorpay} without a JWT
 * (see SecurityConfig). This service verifies the HMAC-SHA256 signature itself before acting.</p>
 *
 * <p>Always returns 200 to prevent Razorpay from retrying known-good events, unless the
 * signature is invalid (401) or the body is malformed (400).</p>
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/payments/webhooks")
public class WebhookController {

    private final PaymentService paymentService;

    public WebhookController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * POST /api/v1/payments/webhooks/razorpay
     *
     * Receives the raw JSON body as a String so we can verify the signature over the exact bytes
     * before parsing. Spring must NOT pre-parse this as JSON.
     */
    @PostMapping(value = "/razorpay", consumes = "application/json")
    public ResponseEntity<Void> razorpay(
            @RequestHeader("X-Razorpay-Signature") String signature,
            @RequestBody String payload) {
        log.info("WebhookController: Razorpay webhook received");
        paymentService.handleWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }
}
