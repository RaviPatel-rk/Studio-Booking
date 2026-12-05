package com.studiobooking.booking.controller;

import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.security.CallerContext;
import com.studiobooking.booking.service.BookingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Every booking, for admins. The gateway requires ADMIN for /api/v1/admin/**; the role is checked again here. */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminBookingController {

    private static final String USER_ROLES = "X-User-Roles";

    private final BookingService service;

    public AdminBookingController(BookingService service) {
        this.service = service;
    }

    @GetMapping("/bookings")
    public PageResponse<BookingResponse> list(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                              @RequestParam(required = false) BookingStatus status,
                                              @RequestParam(required = false) Long studioId,
                                              @RequestParam(required = false) Long customerId,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(roles);
        return service.listForAdmin(status, studioId, customerId, page, size);
    }
}
