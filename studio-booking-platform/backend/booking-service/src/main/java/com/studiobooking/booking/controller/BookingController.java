package com.studiobooking.booking.controller;

import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.CancelRequest;
import com.studiobooking.booking.dto.CancellationPreview;
import com.studiobooking.booking.dto.CreateHoldRequest;
import com.studiobooking.booking.dto.CreateMultiHoldRequest;
import com.studiobooking.booking.dto.InvoiceResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.security.CallerContext;
import com.studiobooking.booking.service.BookingService;
import jakarta.validation.Valid;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** What a logged-in customer does with bookings (PDF 8.4). The gateway requires a valid login for these paths. */
@RestController
@RequestMapping("/api/v1")
public class BookingController {

    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final BookingService service;

    public BookingController(BookingService service) {
        this.service = service;
    }

    /** Reserves the period for a few minutes. Body: studioId, startTime, endTime (ISO with offset). */
    @PostMapping("/bookings/hold")
    public ResponseEntity<BookingResponse> hold(@RequestHeader(value = USER_ID, required = false) String userId,
                                                @Valid @RequestBody CreateHoldRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createHold(CallerContext.userId(userId), request));
    }

    /** Holds several slots of one studio, all or none. Body: studioId and slots[{startTime, endTime}], at most 10. */
    @PostMapping("/bookings/hold/batch")
    public ResponseEntity<List<BookingResponse>> holdMany(
            @RequestHeader(value = USER_ID, required = false) String userId,
            @Valid @RequestBody CreateMultiHoldRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createHolds(CallerContext.userId(userId), request));
    }

    @GetMapping("/bookings/{id}")
    public BookingResponse get(@RequestHeader(value = USER_ID, required = false) String userId,
                               @RequestHeader(value = USER_ROLES, required = false) String roles,
                               @PathVariable Long id) {
        return service.get(id, CallerContext.userId(userId), CallerContext.isAdmin(roles));
    }

    /** What cancelling now would refund (informational until payment-service exists). */
    @GetMapping("/bookings/{id}/cancellation-preview")
    public CancellationPreview cancellationPreview(@RequestHeader(value = USER_ID, required = false) String userId,
                                                   @RequestHeader(value = USER_ROLES, required = false) String roles,
                                                   @PathVariable Long id) {
        return service.cancellationPreview(id, CallerContext.userId(userId), CallerContext.isAdmin(roles));
    }

    /** A receipt for a confirmed or completed booking. */
    @GetMapping("/bookings/{id}/invoice")
    public InvoiceResponse invoice(@RequestHeader(value = USER_ID, required = false) String userId,
                                   @RequestHeader(value = USER_ROLES, required = false) String roles,
                                   @PathVariable Long id) {
        return service.invoice(id, CallerContext.userId(userId), CallerContext.isAdmin(roles));
    }

    /** The customer, the studio's owner or an admin. The reason is optional. */
    @PostMapping("/bookings/{id}/cancel")
    public BookingResponse cancel(@RequestHeader(value = USER_ID, required = false) String userId,
                                  @RequestHeader(value = USER_ROLES, required = false) String roles,
                                  @PathVariable Long id,
                                  @Valid @RequestBody(required = false) CancelRequest request) {
        return service.cancel(id, CallerContext.userId(userId), CallerContext.isAdmin(roles),
                request == null ? null : request.reason());
    }

    /** TESTING ONLY: confirms the booking without a payment. Needs app.booking.test-payment-enabled=true. */
    @PostMapping("/bookings/{id}/test-pay")
    public BookingResponse testPay(@RequestHeader(value = USER_ID, required = false) String userId,
                                   @PathVariable Long id) {
        return service.confirmWithoutPayment(id, CallerContext.userId(userId));
    }

    @GetMapping("/users/me/bookings")
    public PageResponse<BookingResponse> mine(@RequestHeader(value = USER_ID, required = false) String userId,
                                              @RequestParam(required = false) BookingStatus status,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size) {
        return service.listForCustomer(CallerContext.userId(userId), status, page, size);
    }
}
