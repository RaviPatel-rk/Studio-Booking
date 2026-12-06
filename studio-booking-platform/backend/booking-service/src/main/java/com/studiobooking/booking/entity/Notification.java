package com.studiobooking.booking.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * One message in a user's bell. Informational and immutable once created, apart from being marked read.
 * The title and body are composed when the event happens and stored as plain text, so the notification still
 * reads correctly even if the booking or studio changes later (same reason {@link Booking} copies the studio name).
 */
@Entity
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "recipient_user_id", nullable = false, updatable = false)
    private Long recipientUserId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 40)
    private NotificationType type;

    @Column(nullable = false, updatable = false, length = 140)
    private String title;

    @Column(nullable = false, updatable = false, length = 400)
    private String body;

    /** The booking this is about, so the bell can link straight to it. Soft link, no FK. */
    @Column(name = "booking_id", updatable = false)
    private Long bookingId;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(name = "read_at")
    private Instant readAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Notification() {
    }

    public static Notification of(Long recipientUserId, NotificationType type, String title, String body,
                                  Long bookingId) {
        Notification n = new Notification();
        n.recipientUserId = recipientUserId;
        n.type = type;
        n.title = title;
        n.body = body;
        n.bookingId = bookingId;
        n.read = false;
        return n;
    }

    /** Idempotent: marking an already-read notification read again changes nothing. */
    public void markRead(Instant now) {
        if (!read) {
            read = true;
            readAt = now;
        }
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getRecipientUserId() {
        return recipientUserId;
    }

    public NotificationType getType() {
        return type;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public Long getBookingId() {
        return bookingId;
    }

    public boolean isRead() {
        return read;
    }

    public Instant getReadAt() {
        return readAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
