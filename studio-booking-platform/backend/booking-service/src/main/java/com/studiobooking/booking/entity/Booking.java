package com.studiobooking.booking.entity;

import java.math.BigDecimal;
import java.time.Instant;

import com.studiobooking.booking.exception.ApiException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.springframework.http.HttpStatus;

/**
 * One booking of a studio. The state machine lives here: every change of status goes through a method that checks
 * {@link BookingStatus#canMoveTo}. The studio name and timezone are copied at booking time so the booking still
 * reads correctly if the studio is renamed later.
 */
@Entity
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "studio_id", nullable = false, updatable = false)
    private Long studioId;

    @Column(name = "studio_name", nullable = false, updatable = false)
    private String studioName;

    @Column(name = "owner_id", nullable = false, updatable = false)
    private Long ownerId;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private Long customerId;

    @Column(name = "start_time", nullable = false, updatable = false)
    private Instant startTime;

    @Column(name = "end_time", nullable = false, updatable = false)
    private Instant endTime;

    /** end_time plus the studio's buffer at booking time: the studio is busy until then. */
    @Column(name = "blocked_until", nullable = false, updatable = false)
    private Instant blockedUntil;

    @Column(nullable = false, updatable = false, length = 50)
    private String timezone;

    @Column(name = "total_amount", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, updatable = false, length = 3)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BookingStatus status;

    @Column(name = "hold_expires_at")
    private Instant holdExpiresAt;

    @Column(name = "confirmed_at")
    private Instant confirmedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "cancelled_by", length = 20)
    private CancelledBy cancelledBy;

    @Column(name = "cancel_reason", length = 500)
    private String cancelReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Booking() {
    }

    /** A new booking in status HOLD. */
    public static Booking hold(Long studioId, String studioName, Long ownerId, Long customerId, Instant startTime,
                               Instant endTime, Instant blockedUntil, String timezone, BigDecimal totalAmount,
                               String currency, Instant holdExpiresAt) {
        Booking booking = new Booking();
        booking.studioId = studioId;
        booking.studioName = studioName;
        booking.ownerId = ownerId;
        booking.customerId = customerId;
        booking.startTime = startTime;
        booking.endTime = endTime;
        booking.blockedUntil = blockedUntil;
        booking.timezone = timezone;
        booking.totalAmount = totalAmount;
        booking.currency = currency;
        booking.status = BookingStatus.HOLD;
        booking.holdExpiresAt = holdExpiresAt;
        return booking;
    }

    // ---- state machine ----

    /** Payment has started. Does nothing when it already has (payment retries). */
    public void markPendingPayment(Instant newExpiry) {
        if (status == BookingStatus.PENDING_PAYMENT) {
            return;
        }
        moveTo(BookingStatus.PENDING_PAYMENT);
        holdExpiresAt = newExpiry;
    }

    /** Payment succeeded. Does nothing when already confirmed (webhooks are delivered more than once). */
    public void confirm(Instant now) {
        if (status == BookingStatus.CONFIRMED) {
            return;
        }
        moveTo(BookingStatus.CONFIRMED);
        holdExpiresAt = null;
        confirmedAt = now;
    }

    /** Does nothing when already cancelled (a double click or a retry). */
    public void cancel(CancelledBy by, String reason, Instant now) {
        if (status == BookingStatus.CANCELLED) {
            return;
        }
        if (status == BookingStatus.CONFIRMED && !startTime.isAfter(now)) {
            throw new ApiException(HttpStatus.CONFLICT, "The booking has already started and cannot be cancelled");
        }
        moveTo(BookingStatus.CANCELLED);
        holdExpiresAt = null;
        cancelledAt = now;
        cancelledBy = by;
        cancelReason = reason;
    }

    /** The owner marks a confirmed booking as done once its time has passed. */
    public void complete(Instant now) {
        if (status == BookingStatus.CONFIRMED && endTime.isAfter(now)) {
            throw new ApiException(HttpStatus.CONFLICT, "The booking has not ended yet");
        }
        moveTo(BookingStatus.COMPLETED);
    }

    private void moveTo(BookingStatus next) {
        if (!status.canMoveTo(next)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "A booking that is " + status + " cannot become " + next);
        }
        status = next;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getStudioId() {
        return studioId;
    }

    public String getStudioName() {
        return studioName;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public Instant getStartTime() {
        return startTime;
    }

    public Instant getEndTime() {
        return endTime;
    }

    public Instant getBlockedUntil() {
        return blockedUntil;
    }

    public String getTimezone() {
        return timezone;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public String getCurrency() {
        return currency;
    }

    public BookingStatus getStatus() {
        return status;
    }

    public Instant getHoldExpiresAt() {
        return holdExpiresAt;
    }

    public Instant getConfirmedAt() {
        return confirmedAt;
    }

    public Instant getCancelledAt() {
        return cancelledAt;
    }

    public CancelledBy getCancelledBy() {
        return cancelledBy;
    }

    public String getCancelReason() {
        return cancelReason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
