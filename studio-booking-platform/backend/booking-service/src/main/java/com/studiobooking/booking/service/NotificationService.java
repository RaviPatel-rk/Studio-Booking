package com.studiobooking.booking.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.studiobooking.booking.dto.NotificationResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.CancelledBy;
import com.studiobooking.booking.entity.Notification;
import com.studiobooking.booking.entity.NotificationType;
import com.studiobooking.booking.exception.ApiException;
import com.studiobooking.booking.repository.NotificationRepository;
import com.studiobooking.booking.util.Paging;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Writes and reads the owner's bell notifications.
 *
 * The "write" methods are called from inside {@link BookingService}'s transactions, so a notification is committed
 * with the booking change that caused it: an owner never sees an alert for a confirmation that was rolled back, and
 * a confirmation never lands without its alert. The caller is responsible for firing these only on a real state
 * change (confirm and cancel are idempotent against retries), so no notification is created twice for one event.
 *
 * The message text is composed here and stored as plain text, because the bell has to read correctly even after the
 * booking or studio changes. Times are shown in the studio's own timezone, like the rest of booking-service.
 */
@Service
public class NotificationService {

    private static final DateTimeFormatter WHEN =
            DateTimeFormatter.ofPattern("EEE d MMM, h:mm a", Locale.ENGLISH);
    private static final DateTimeFormatter TO =
            DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

    private final NotificationRepository notifications;
    private final Clock clock;

    public NotificationService(NotificationRepository notifications, Clock clock) {
        this.notifications = notifications;
        this.clock = clock;
    }

    /** A customer confirmed (paid for) a booking: tell the studio's owner. */
    public void bookingConfirmed(Booking booking) {
        String body = booking.getStudioName() + " is booked for " + when(booking) + "  ·  "
                + money(booking.getCurrency(), booking.getTotalAmount()) + ".";
        save(booking.getOwnerId(), NotificationType.BOOKING_CONFIRMED, "New booking confirmed", body, booking.getId());
    }

    /** A confirmed booking was cancelled by someone other than the owner: tell the owner the slot is free again. */
    public void bookingCancelled(Booking booking, CancelledBy by) {
        String who = by == CancelledBy.ADMIN ? "an administrator" : "the customer";
        String body = "The " + when(booking) + " booking at " + booking.getStudioName()
                + " was cancelled by " + who + ".";
        save(booking.getOwnerId(), NotificationType.BOOKING_CANCELLED, "Booking cancelled", body, booking.getId());
    }

    private void save(Long recipientUserId, NotificationType type, String title, String body, Long bookingId) {
        notifications.save(Notification.of(recipientUserId, type, title, body, bookingId));
    }

    // ---- reads ----

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(Long recipientUserId, int page, int size) {
        return PageResponse.from(
                notifications.findByRecipientUserIdOrderByCreatedAtDesc(recipientUserId,
                        Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                NotificationResponse::from);
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long recipientUserId) {
        return notifications.countByRecipientUserIdAndReadFalse(recipientUserId);
    }

    /** Marks one notification read. A notification that is not this user's is reported as not found. */
    @Transactional
    public void markRead(Long id, Long recipientUserId) {
        Notification n = notifications.findById(id)
                .filter(found -> found.getRecipientUserId().equals(recipientUserId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        n.markRead(clock.instant());
    }

    @Transactional
    public int markAllRead(Long recipientUserId) {
        return notifications.markAllRead(recipientUserId, clock.instant());
    }

    // ---- message helpers ----

    private static String when(Booking booking) {
        ZoneId zone = ZoneId.of(booking.getTimezone());
        ZonedDateTime start = booking.getStartTime().atZone(zone);
        ZonedDateTime end = booking.getEndTime().atZone(zone);
        return start.format(WHEN) + " to " + end.format(TO);
    }

    /** Whole rupees read better without a trailing ".00", like the cards on the site. */
    private static String money(String currency, BigDecimal amount) {
        BigDecimal whole = amount.stripTrailingZeros();
        String number = whole.scale() <= 0 ? whole.toPlainString() : amount.toPlainString();
        String symbol = "INR".equalsIgnoreCase(currency) ? "₹" : currency + " ";
        return symbol + number;
    }
}
