package com.studiobooking.booking.service;

import java.time.Clock;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Frees the slots of unpaid bookings whose hold has run out. */
@Component
public class HoldExpiryJob {

    private final BookingService bookingService;
    private final Clock clock;

    public HoldExpiryJob(BookingService bookingService, Clock clock) {
        this.bookingService = bookingService;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.booking.expiry-check-millis:30000}")
    public void run() {
        bookingService.expireOverdue(clock.instant());
    }
}
