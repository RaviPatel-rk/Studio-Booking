package com.studiobooking.booking.service;

import java.time.Clock;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Reminds the customer and the owner shortly before a confirmed booking starts (in-app notification, once each). */
@Component
public class ReminderJob {

    private final BookingService bookingService;
    private final Clock clock;
    private final int hoursAhead;

    public ReminderJob(BookingService bookingService, Clock clock,
                       @Value("${app.booking.reminder-hours-ahead:24}") int hoursAhead) {
        this.bookingService = bookingService;
        this.clock = clock;
        this.hoursAhead = hoursAhead;
    }

    @Scheduled(fixedDelayString = "${app.booking.reminder-check-millis:600000}")
    public void run() {
        bookingService.sendReminders(clock.instant(), hoursAhead);
    }
}
