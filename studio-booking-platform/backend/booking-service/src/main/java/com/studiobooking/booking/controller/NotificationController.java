package com.studiobooking.booking.controller;

import java.util.Map;

import com.studiobooking.booking.dto.NotificationResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.security.CallerContext;
import com.studiobooking.booking.service.NotificationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The caller's own in-app notifications. Any logged-in user. */
@RestController
@RequestMapping("/api/v1/users/me/notifications")
public class NotificationController {

    private static final String USER_ID = "X-User-Id";

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<NotificationResponse> list(@RequestHeader(value = USER_ID, required = false) String userId,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "20") int size) {
        return service.list(CallerContext.userId(userId), page, size);
    }

    /** {"unread": 3}, for the bell in the navigation bar. */
    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(@RequestHeader(value = USER_ID, required = false) String userId) {
        return Map.of("unread", service.unreadCount(CallerContext.userId(userId)));
    }

    @PostMapping("/{id}/read")
    public NotificationResponse markRead(@RequestHeader(value = USER_ID, required = false) String userId,
                                         @PathVariable Long id) {
        return service.markRead(CallerContext.userId(userId), id);
    }

    @PostMapping("/read-all")
    public Map<String, Integer> markAllRead(@RequestHeader(value = USER_ID, required = false) String userId) {
        return Map.of("updated", service.markAllRead(CallerContext.userId(userId)));
    }
}
