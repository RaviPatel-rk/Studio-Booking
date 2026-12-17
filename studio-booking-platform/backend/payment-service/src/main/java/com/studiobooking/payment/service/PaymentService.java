package com.studiobooking.payment.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.studiobooking.payment.client.BookingClient;
import com.studiobooking.payment.client.BookingClient.BookingSummary;
import com.studiobooking.payment.dto.AdminReportResponse;
import com.studiobooking.payment.dto.CreateOrderRequest;
import com.studiobooking.payment.dto.EarningsResponse;
import com.studiobooking.payment.dto.PageResponse;
import com.studiobooking.payment.dto.PaymentResponse;
import com.studiobooking.payment.dto.RefundRequest;
import com.studiobooking.payment.entity.Payment;
import com.studiobooking.payment.entity.PaymentStatus;
import com.studiobooking.payment.exception.ApiException;
import com.studiobooking.payment.repository.PaymentRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/*
 * RAZORPAY INTEGRATION -- NOT ACTIVE YET
 *
 * When you have credentials, do the following:
 *   1. Uncomment the Razorpay dependency in pom.xml.
 *   2. Set app.razorpay.key-id, key-secret and webhook-secret in
 *      config-repo/payment-service.properties.
 *   3. Search for "RAZORPAY_TODO" in this file and uncomment those blocks.
 *   4. Remove the instant-confirm fallback paths marked "INSTANT_CONFIRM".
 *
 * Current behaviour (no credentials):
 *   POST /payments/pay       -- creates a payment row, marks it CAPTURED immediately,
 *                               and calls booking-service /confirm (no gateway involved).
 *   POST /payments/refund  -- marks the payment REFUNDED immediately (no money moved).
 */

/**
 * Core payment logic.
 * Amounts stored internally in INR rupees (BigDecimal, 2 dp).
 * Razorpay requires paise (rupees x 100) -- conversion is kept as a commented block
 * so it is ready when credentials are available.
 */
@Slf4j
@Service
public class PaymentService {

    private static final String CURRENCY = "INR";

    private final BigDecimal commissionRate;
    private final PaymentRepository paymentRepository;
    private final BookingClient bookingClient;

    public PaymentService(PaymentRepository paymentRepository,
                          BookingClient bookingClient,
                          @Value("${app.payment.commission-rate:0.10}") BigDecimal commissionRate) {
        this.paymentRepository = paymentRepository;
        this.bookingClient = bookingClient;
        this.commissionRate = commissionRate;

        // RAZORPAY_TODO: initialise RazorpayClient here once SDK is on the classpath.
        // this.razorpayClient = new RazorpayClient(keyId, keySecret);
    }

    // ---- Customer: pay ----------------------------------------------------------

    /**
     * INSTANT_CONFIRM path (no Razorpay):
     * Creates a payment row, captures it immediately and confirms the booking.
     * Called by POST /payments/pay.
     *
     * RAZORPAY_TODO: replace this method body with:
     *   1. Create a Razorpay order (amounts in paise).
     *   2. Save payment row as PENDING.
     *   3. Call bookingClient.notifyPaymentStarted(bookingId).
     *   4. Return the razorpayOrderId to the browser for checkout.
     *   Then handle the actual capture in handleWebhook().
     */
    @Transactional
    public PaymentResponse pay(Long customerId, CreateOrderRequest request) {
        Long bookingId = request.bookingId();
        log.info("PaymentService: pay initiated - customerId={}, bookingId={}", customerId, bookingId);

        // Idempotency: if already captured, return as-is.
        Payment existing = paymentRepository.findByBookingId(bookingId).orElse(null);
        if (existing != null && existing.getStatus() == PaymentStatus.CAPTURED) {
            log.info("PaymentService: booking {} already paid, returning existing payment", bookingId);
            return PaymentResponse.from(existing);
        }
        if (existing != null && existing.getStatus() == PaymentStatus.REFUNDED) {
            throw new ApiException(HttpStatus.CONFLICT, "Payment for this booking has already been refunded");
        }

        // Fetch booking to validate and get amount.
        BookingSummary booking = bookingClient.getBooking(bookingId);
        if (booking == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Booking not found");
        }
        if (!customerId.equals(booking.customerId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only pay for your own bookings");
        }
        String status = booking.status();
        if (!"HOLD".equals(status) && !"PENDING_PAYMENT".equals(status)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Booking is not in a payable state (status=" + status + ")");
        }
        BigDecimal amount = booking.totalAmount();
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Booking has no price set");
        }

        // Create payment row and capture immediately (no Razorpay gateway).
        Payment payment = existing != null ? existing
                : Payment.create(bookingId, booking.studioId(), customerId,
                        booking.ownerId(), amount, CURRENCY, commissionRate);
        // INSTANT_CONFIRM: skip Razorpay order and jump straight to captured.
        payment.capture("INSTANT-" + bookingId, "INSTANT");
        payment = paymentRepository.save(payment);
        log.info("PaymentService: payment captured instantly - paymentId={}, bookingId={}", payment.getId(), bookingId);

        // Confirm the booking.
        bookingClient.confirmBooking(bookingId);
        log.info("PaymentService: booking confirmed - bookingId={}", bookingId);

        return PaymentResponse.from(payment);
    }

    // ---- Webhook (Razorpay -- not active yet) ------------------------------------

    /**
     * RAZORPAY_TODO: uncomment and implement once the SDK is available.
     * The gateway allows POST /api/v1/payments/webhooks/razorpay without a JWT.
     * Verify the HMAC-SHA256 signature with the webhook secret before acting.
     *
     * Sketch:
     *   boolean valid = Utils.verifyWebhookSignature(payload, signature, webhookSecret);
     *   if (!valid) throw new ApiException(UNAUTHORIZED, "Invalid webhook signature");
     *   JSONObject body = new JSONObject(payload);
     *   String event = body.optString("event");
     *   if ("payment.captured".equals(event)) { ... capture + confirmBooking ... }
     *   if ("payment.failed".equals(event))   { ... fail payment row ... }
     */
    public void handleWebhook(String payload, String signature) {
        // Not active until Razorpay credentials are configured.
        log.warn("PaymentService: webhook received but Razorpay is not configured - ignoring");
    }

    // ---- Admin: refund -----------------------------------------------------------

    /**
     * INSTANT_CONFIRM: marks the payment REFUNDED immediately -- no money is moved.
     * RAZORPAY_TODO: call razorpayClient.payments.refund(razorpayPaymentId, ...) before marking refunded.
     */
    @Transactional
    public PaymentResponse refund(Long paymentId, RefundRequest request) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found"));

        if (!payment.getStatus().isRefundable()) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Payment cannot be refunded (status=" + payment.getStatus() + ")");
        }
        BigDecimal refundAmount = request.amount() != null ? request.amount() : payment.getAmount();
        if (refundAmount.compareTo(payment.getAmount()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Refund amount cannot exceed the original payment amount");
        }

        // INSTANT_CONFIRM: no real gateway call; mark refunded straight away.
        // RAZORPAY_TODO: replace "INSTANT-REFUND-..." with the real razorpayRefundId from the API response.
        payment.refund(refundAmount, request.reason(), "INSTANT-REFUND-" + paymentId);
        log.info("PaymentService: payment {} refunded (instant, no gateway)", paymentId);
        return PaymentResponse.from(paymentRepository.save(payment));
    }

    // ---- Customer: get own payment -----------------------------------------------

    @Transactional(readOnly = true)
    public PaymentResponse getForCustomer(Long paymentId, Long customerId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found"));
        if (!customerId.equals(payment.getCustomerId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Payment not found");
        }
        return PaymentResponse.from(payment);
    }

    // ---- Admin -------------------------------------------------------------------

    @Transactional(readOnly = true)
    public PaymentResponse getForAdmin(Long paymentId) {
        return PaymentResponse.from(paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found")));
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> listForAdmin(PaymentStatus status, int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, Math.min(size, 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        if (status != null) {
            return PageResponse.from(
                    paymentRepository.findByStatusOrderByCreatedAtDesc(status, pageRequest),
                    PaymentResponse::from);
        }
        return PageResponse.from(
                paymentRepository.findAllByOrderByCreatedAtDesc(pageRequest),
                PaymentResponse::from);
    }

    @Transactional(readOnly = true)
    public AdminReportResponse report(Instant from, Instant to, int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, Math.min(size, 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        BigDecimal totalRevenue    = paymentRepository.sumRevenueBetween(from, to);
        BigDecimal totalCommission = paymentRepository.sumCommissionBetween(from, to);
        BigDecimal totalOwnerPayouts = totalRevenue.subtract(totalCommission);
        long total    = paymentRepository.count();
        long captured = paymentRepository.findByStatusOrderByCreatedAtDesc(
                PaymentStatus.CAPTURED, PageRequest.of(0, 1)).getTotalElements();
        long refunded = paymentRepository.findByStatusOrderByCreatedAtDesc(
                PaymentStatus.REFUNDED, PageRequest.of(0, 1)).getTotalElements();
        List<PaymentResponse> payments = PageResponse.from(
                paymentRepository.findAllByOrderByCreatedAtDesc(pageRequest),
                PaymentResponse::from).content();
        return new AdminReportResponse(from.toString(), to.toString(), totalRevenue,
                totalCommission, totalOwnerPayouts, total, captured, refunded, payments);
    }

    // ---- Owner -------------------------------------------------------------------

    @Transactional(readOnly = true)
    public EarningsResponse earnings(Long ownerId, int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, Math.min(size, 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        BigDecimal totalEarnings = paymentRepository.sumOwnerPayout(ownerId);
        List<Payment> pendingList = paymentRepository
                .findByOwnerIdAndStatusAndPayoutAtIsNull(ownerId, PaymentStatus.CAPTURED);
        BigDecimal pendingPayout = pendingList.stream()
                .map(Payment::getOwnerPayout)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paidOut = totalEarnings.subtract(pendingPayout);
        List<PaymentResponse> recent = PageResponse.from(
                paymentRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId, pageRequest),
                PaymentResponse::from).content();
        return new EarningsResponse(totalEarnings, pendingPayout, paidOut, CURRENCY, recent);
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> payouts(Long ownerId, int page, int size) {
        PageRequest pageRequest = PageRequest.of(page, Math.min(size, 50),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return PageResponse.from(
                paymentRepository.findByOwnerIdOrderByCreatedAtDesc(ownerId, pageRequest),
                PaymentResponse::from);
    }
}
