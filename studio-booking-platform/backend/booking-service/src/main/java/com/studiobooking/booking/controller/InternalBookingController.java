package com.studiobooking.booking.controller;

import java.time.Instant;
import java.util.List;

import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.BusyRange;
import com.studiobooking.booking.service.BookingService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Service-to-service only: studio-service (busy periods) and payment-service (payment started, payment succeeded).
 * The api-gateway has no route for /internal, so browsers cannot reach it. It must stay that way: there is no login
 * check here.
 */
@RestController
@RequestMapping("/internal/v1/bookings")
public class InternalBookingController {

    private final BookingService service;

    public InternalBookingController(BookingService service) {
        this.service = service;
    }

    /** Example: /internal/v1/bookings/busy?studioId=7&from=2026-12-05T00:00:00Z&to=2026-12-06T00:00:00Z */
    @GetMapping("/busy")
    public List<BusyRange> busy(@RequestParam Long studioId,
                                @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
                                @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to) {
        return service.busyRanges(studioId, from, to);
    }

    @GetMapping("/{id}")
    public BookingResponse get(@PathVariable Long id) {
        return service.getInternal(id);
    }

    /** Payment began: the booking moves to PENDING_PAYMENT with a longer expiry. Safe to repeat. */
    @PostMapping("/{id}/payment-started")
    public BookingResponse paymentStarted(@PathVariable Long id) {
        return service.paymentStarted(id);
    }

    /** Payment succeeded: the booking becomes CONFIRMED. Safe to repeat. 409 if it was already cancelled. */
    @PostMapping("/{id}/confirm")
    public BookingResponse confirm(@PathVariable Long id) {
        return service.confirm(id);
    }
}
