package com.studiobooking.booking.entity;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class BookingStatusTest {

    @Test
    void allowedMoves() {
        assertTrue(BookingStatus.HOLD.canMoveTo(BookingStatus.PENDING_PAYMENT));
        assertTrue(BookingStatus.HOLD.canMoveTo(BookingStatus.CONFIRMED));
        assertTrue(BookingStatus.HOLD.canMoveTo(BookingStatus.CANCELLED));
        assertTrue(BookingStatus.PENDING_PAYMENT.canMoveTo(BookingStatus.CONFIRMED));
        assertTrue(BookingStatus.PENDING_PAYMENT.canMoveTo(BookingStatus.CANCELLED));
        assertTrue(BookingStatus.CONFIRMED.canMoveTo(BookingStatus.COMPLETED));
        assertTrue(BookingStatus.CONFIRMED.canMoveTo(BookingStatus.CANCELLED));
    }

    @Test
    void forbiddenMoves() {
        assertFalse(BookingStatus.HOLD.canMoveTo(BookingStatus.COMPLETED));
        assertFalse(BookingStatus.PENDING_PAYMENT.canMoveTo(BookingStatus.HOLD));
        assertFalse(BookingStatus.CONFIRMED.canMoveTo(BookingStatus.HOLD));
        for (BookingStatus next : BookingStatus.values()) {
            assertFalse(BookingStatus.CANCELLED.canMoveTo(next));
            assertFalse(BookingStatus.COMPLETED.canMoveTo(next));
        }
    }

    @Test
    void onlyHoldAndPendingPaymentAreUnpaid() {
        assertTrue(BookingStatus.HOLD.isUnpaid());
        assertTrue(BookingStatus.PENDING_PAYMENT.isUnpaid());
        assertFalse(BookingStatus.CONFIRMED.isUnpaid());
        assertFalse(BookingStatus.CANCELLED.isUnpaid());
    }

    @Test
    void cancelledBookingsDoNotBlockTheStudio() {
        assertFalse(BookingStatus.BLOCKING.contains(BookingStatus.CANCELLED));
        assertTrue(BookingStatus.BLOCKING.contains(BookingStatus.HOLD));
        assertTrue(BookingStatus.BLOCKING.contains(BookingStatus.CONFIRMED));
    }
}
