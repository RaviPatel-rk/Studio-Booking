package com.studiobooking.booking.controller;

import java.time.OffsetDateTime;
import java.util.List;

import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.OwnerDashboard;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.security.CallerContext;
import com.studiobooking.booking.service.BookingService;
import com.studiobooking.booking.service.OwnerOverviewService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Bookings of the owner's studios, plus the dashboard and calendar built from them (PDF 8.6).
 * The gateway already requires OWNER for /api/v1/owner/**; the role is checked again here.
 */
@RestController
@RequestMapping("/api/v1/owner")
public class OwnerBookingController {

    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final BookingService bookingService;
    private final OwnerOverviewService overviewService;

    public OwnerBookingController(BookingService bookingService, OwnerOverviewService overviewService) {
        this.bookingService = bookingService;
        this.overviewService = overviewService;
    }

    /** Filters: status, studioId, from and to (on the start time, ISO with offset). */
    @GetMapping("/bookings")
    public PageResponse<BookingResponse> list(@RequestHeader(value = USER_ID, required = false) String userId,
                                              @RequestHeader(value = USER_ROLES, required = false) String roles,
                                              @RequestParam(required = false) BookingStatus status,
                                              @RequestParam(required = false) Long studioId,
                                              @RequestParam(required = false)
                                              @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime from,
                                              @RequestParam(required = false)
                                              @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime to,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size) {
        return bookingService.listForOwner(CallerContext.requireOwner(userId, roles), status, studioId, from, to,
                page, size);
    }

    /** Marks a confirmed booking as done once its time has passed. */
    @PostMapping("/bookings/{id}/complete")
    public BookingResponse complete(@RequestHeader(value = USER_ID, required = false) String userId,
                                    @RequestHeader(value = USER_ROLES, required = false) String roles,
                                    @PathVariable Long id) {
        return bookingService.complete(id, CallerContext.requireOwner(userId, roles));
    }

    @GetMapping("/dashboard")
    public OwnerDashboard dashboard(@RequestHeader(value = USER_ID, required = false) String userId,
                                    @RequestHeader(value = USER_ROLES, required = false) String roles) {
        return overviewService.dashboard(CallerContext.requireOwner(userId, roles));
    }

    /** Example: /owner/calendar?from=2026-12-01T00:00:00%2B05:30&to=2027-01-01T00:00:00%2B05:30 (at most 62 days). */
    @GetMapping("/calendar")
    public List<BookingResponse> calendar(@RequestHeader(value = USER_ID, required = false) String userId,
                                          @RequestHeader(value = USER_ROLES, required = false) String roles,
                                          @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                                          OffsetDateTime from,
                                          @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                                          OffsetDateTime to) {
        return overviewService.calendar(CallerContext.requireOwner(userId, roles), from, to);
    }
}
