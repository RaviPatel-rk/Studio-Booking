package com.studiobooking.booking.entity;

import java.util.Set;

/**
 * HOLD            the slot is reserved for a few minutes while the customer pays
 * PENDING_PAYMENT payment has started (payment-service); the hold is extended
 * CONFIRMED       paid
 * CANCELLED       cancelled by someone, or the hold expired
 * COMPLETED       the booked time has passed and the owner marked it done
 *
 * Allowed moves: HOLD -> PENDING_PAYMENT | CONFIRMED | CANCELLED, PENDING_PAYMENT -> CONFIRMED | CANCELLED,
 * CONFIRMED -> COMPLETED | CANCELLED. CANCELLED and COMPLETED are final.
 */
public enum BookingStatus {
    HOLD,
    PENDING_PAYMENT,
    CONFIRMED,
    CANCELLED,
    COMPLETED;

    /** Statuses whose time range blocks the studio. Must match the WHERE of the exclusion constraint in V1. */
    public static final Set<BookingStatus> BLOCKING = Set.of(HOLD, PENDING_PAYMENT, CONFIRMED, COMPLETED);

    /** Statuses that count as a live booking on a calendar (not cancelled). */
    public static final Set<BookingStatus> LIVE = BLOCKING;

    public boolean canMoveTo(BookingStatus next) {
        return switch (this) {
            case HOLD -> next == PENDING_PAYMENT || next == CONFIRMED || next == CANCELLED;
            case PENDING_PAYMENT -> next == CONFIRMED || next == CANCELLED;
            case CONFIRMED -> next == COMPLETED || next == CANCELLED;
            case CANCELLED, COMPLETED -> false;
        };
    }

    /** True while the booking is waiting for payment and has an expiry time. */
    public boolean isUnpaid() {
        return this == HOLD || this == PENDING_PAYMENT;
    }
}
