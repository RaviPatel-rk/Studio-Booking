package com.studiobooking.booking.entity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.Instant;

import com.studiobooking.booking.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class BookingTest {

    private static final Instant NOW = Instant.parse("2026-12-05T08:00:00Z");
    private static final Instant START = NOW.plusSeconds(3600);
    private static final Instant END = START.plusSeconds(7200);

    private static Booking newHold() {
        return Booking.hold(1L, "Loft", 10L, 20L, START, END, END, "Asia/Kolkata", new BigDecimal("2400.00"), "INR",
                NOW.plusSeconds(600));
    }

    @Test
    void aNewBookingIsAHoldWithAnExpiry() {
        Booking booking = newHold();
        assertEquals(BookingStatus.HOLD, booking.getStatus());
        assertEquals(NOW.plusSeconds(600), booking.getHoldExpiresAt());
    }

    @Test
    void confirmingClearsTheExpiryAndIsRepeatable() {
        Booking booking = newHold();
        booking.confirm(NOW);
        booking.confirm(NOW.plusSeconds(5));
        assertEquals(BookingStatus.CONFIRMED, booking.getStatus());
        assertNull(booking.getHoldExpiresAt());
        assertEquals(NOW, booking.getConfirmedAt());
    }

    @Test
    void paymentStartedExtendsTheHoldAndIsRepeatable() {
        Booking booking = newHold();
        booking.markPendingPayment(NOW.plusSeconds(900));
        booking.markPendingPayment(NOW.plusSeconds(5000));
        assertEquals(BookingStatus.PENDING_PAYMENT, booking.getStatus());
        assertEquals(NOW.plusSeconds(900), booking.getHoldExpiresAt());
    }

    @Test
    void aCancelledBookingCannotBeConfirmed() {
        Booking booking = newHold();
        booking.cancel(CancelledBy.SYSTEM, "expired", NOW);
        ApiException e = assertThrows(ApiException.class, () -> booking.confirm(NOW));
        assertEquals(HttpStatus.CONFLICT, e.getStatus());
    }

    @Test
    void cancellingTwiceDoesNothingTheSecondTime() {
        Booking booking = newHold();
        booking.cancel(CancelledBy.CUSTOMER, "changed my mind", NOW);
        booking.cancel(CancelledBy.OWNER, "again", NOW.plusSeconds(10));
        assertEquals(CancelledBy.CUSTOMER, booking.getCancelledBy());
        assertEquals("changed my mind", booking.getCancelReason());
    }

    @Test
    void aConfirmedBookingCanBeCancelledBeforeItStarts() {
        Booking booking = newHold();
        booking.confirm(NOW);
        booking.cancel(CancelledBy.CUSTOMER, null, NOW.plusSeconds(60));
        assertEquals(BookingStatus.CANCELLED, booking.getStatus());
    }

    @Test
    void aConfirmedBookingThatHasStartedCannotBeCancelled() {
        Booking booking = newHold();
        booking.confirm(NOW);
        assertThrows(ApiException.class, () -> booking.cancel(CancelledBy.CUSTOMER, null, START.plusSeconds(1)));
    }

    @Test
    void onlyAConfirmedBookingThatHasEndedCanBeCompleted() {
        Booking booking = newHold();
        assertThrows(ApiException.class, () -> booking.complete(END.plusSeconds(1)));

        booking.confirm(NOW);
        assertThrows(ApiException.class, () -> booking.complete(END.minusSeconds(1)));

        booking.complete(END.plusSeconds(1));
        assertEquals(BookingStatus.COMPLETED, booking.getStatus());
    }

    @Test
    void aCompletedBookingIsFinal() {
        Booking booking = newHold();
        booking.confirm(NOW);
        booking.complete(END.plusSeconds(1));
        assertThrows(ApiException.class, () -> booking.cancel(CancelledBy.ADMIN, null, END.plusSeconds(2)));
    }
}
