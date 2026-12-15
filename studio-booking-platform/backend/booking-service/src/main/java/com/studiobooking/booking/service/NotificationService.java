package com.studiobooking.booking.service;

import java.time.Clock;

import com.studiobooking.booking.dto.NotificationResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.entity.Notification;
import com.studiobooking.booking.exception.ApiException;
import com.studiobooking.booking.repository.NotificationRepository;
import com.studiobooking.booking.util.Paging;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * In-app notifications. The booking code calls {@link #send} inside its own transaction, so a notification exists
 * exactly when the change it describes was saved. Nothing is sent by e-mail or SMS.
 */
@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final Clock clock;

    public NotificationService(NotificationRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional
    public void send(Long userId, String type, String title, String message, Long bookingId) {
        repository.save(new Notification(userId, type, title, message, bookingId));
    }

    @Transactional(readOnly = true)
    public boolean alreadySent(Long userId, Long bookingId, String type) {
        return repository.existsByUserIdAndBookingIdAndType(userId, bookingId, type);
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(Long userId, int page, int size) {
        return PageResponse.from(repository.findByUserId(userId,
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), NotificationResponse::from);
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return repository.countByUserIdAndReadAtIsNull(userId);
    }

    /** Someone else's notification is reported as "not found". */
    @Transactional
    public NotificationResponse markRead(Long userId, Long id) {
        Notification notification = repository.findById(id)
                .filter(n -> n.getUserId().equals(userId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        notification.markRead(clock.instant());
        return NotificationResponse.from(notification);
    }

    @Transactional
    public int markAllRead(Long userId) {
        return repository.markAllRead(userId, clock.instant());
    }
}
