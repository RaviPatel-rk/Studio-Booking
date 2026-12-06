package com.studiobooking.booking.controller;

import java.util.Map;

import com.studiobooking.booking.dto.NotificationResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.security.CallerContext;
import com.studiobooking.booking.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * The owner's bell: the alerts raised when their studios are booked or cancelled.
 * The gateway already requires OWNER for /api/v1/owner/**; the role is checked again here, and every query is scoped
 * to the caller's own user id so one owner can never read or clear another's notifications.
 */
@RestController
@RequestMapping("/api/v1/owner/notifications")
public class OwnerNotificationController {

    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final NotificationService notificationService;

    public OwnerNotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public PageResponse<NotificationResponse> list(@RequestHeader(value = USER_ID, required = false) String userId,
                                                   @RequestHeader(value = USER_ROLES, required = false) String roles,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "20") int size) {
        return notificationService.list(CallerContext.requireOwner(userId, roles), page, size);
    }

    /** Just the number, for the bell badge. Cheap enough to poll. */
    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(@RequestHeader(value = USER_ID, required = false) String userId,
                                         @RequestHeader(value = USER_ROLES, required = false) String roles) {
        return Map.of("count", notificationService.unreadCount(CallerContext.requireOwner(userId, roles)));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@RequestHeader(value = USER_ID, required = false) String userId,
                                         @RequestHeader(value = USER_ROLES, required = false) String roles,
                                         @PathVariable Long id) {
        notificationService.markRead(id, CallerContext.requireOwner(userId, roles));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/read-all")
    public Map<String, Integer> markAllRead(@RequestHeader(value = USER_ID, required = false) String userId,
                                            @RequestHeader(value = USER_ROLES, required = false) String roles) {
        return Map.of("marked", notificationService.markAllRead(CallerContext.requireOwner(userId, roles)));
    }
}
