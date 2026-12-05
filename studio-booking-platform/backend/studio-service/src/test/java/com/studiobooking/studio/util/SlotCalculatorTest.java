package com.studiobooking.studio.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import com.studiobooking.studio.dto.SlotResponse;
import com.studiobooking.studio.entity.AvailabilityRule;
import com.studiobooking.studio.entity.BlockedSlot;
import com.studiobooking.studio.entity.PricingRule;
import org.junit.jupiter.api.Test;

class SlotCalculatorTest {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final LocalDate DAY = LocalDate.of(2026, 12, 7);
    private static final Instant LONG_AGO = Instant.parse("2020-01-01T00:00:00Z");
    private static final List<PricingRule> PRICES = List.of(PricingRule.defaultPrice(1L, new BigDecimal("1200")));

    private static AvailabilityRule opening(int fromHour, int toHour) {
        return new AvailabilityRule(1L, 1, LocalTime.of(fromHour, 0), LocalTime.of(toHour, 0));
    }

    private static Instant at(int hour) {
        return ZonedDateTime.of(DAY, LocalTime.of(hour, 0), ZONE).toInstant();
    }

    @Test
    void cutsTheOpeningWindowIntoSlotsThatEndInsideIt() {
        // 09:00-12:00, 60-minute slots every 60 minutes: 09, 10, 11.
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(), PRICES,
                60, 60, LONG_AGO);
        assertEquals(3, slots.size());
        assertEquals(LocalTime.of(11, 0), slots.get(2).startTime().toLocalTime());
    }

    @Test
    void aLongerBookingHasFewerSlots() {
        // 2-hour bookings in 09:00-12:00 start at 09 and 10 only.
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(), PRICES,
                120, 60, LONG_AGO);
        assertEquals(2, slots.size());
        assertEquals(new BigDecimal("2400.00"), slots.get(0).price());
    }

    @Test
    void slotsStartEveryIntervalNotEveryDuration() {
        // 30-minute grid, 60-minute bookings, 09:00-11:00: 09:00, 09:30, 10:00.
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 11)), List.of(), PRICES,
                60, 30, LONG_AGO);
        assertEquals(3, slots.size());
    }

    @Test
    void aBlockedPeriodRemovesTheSlotsItTouches() {
        // Blocked 10:30-11:30 removes the 10:00 and 11:00 slots but keeps 09:00.
        BlockedSlot blocked = new BlockedSlot(1L, at(10).plusSeconds(1800), at(11).plusSeconds(1800), "maintenance");
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(blocked),
                PRICES, 60, 60, LONG_AGO);
        assertEquals(1, slots.size());
        assertEquals(LocalTime.of(9, 0), slots.get(0).startTime().toLocalTime());
    }

    @Test
    void aBlockedPeriodThatOnlyTouchesTheEdgeDoesNotRemoveTheSlot() {
        // Blocked 10:00-11:00 leaves 09:00 (ends at 10:00) and 11:00 (starts at 11:00).
        BlockedSlot blocked = new BlockedSlot(1L, at(10), at(11), null);
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(blocked),
                PRICES, 60, 60, LONG_AGO);
        assertEquals(2, slots.size());
    }

    @Test
    void slotsThatAlreadyStartedAreLeftOut() {
        Instant now = at(10).plusSeconds(60);
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(), PRICES,
                60, 60, now);
        assertEquals(1, slots.size());
        assertEquals(LocalTime.of(11, 0), slots.get(0).startTime().toLocalTime());
    }

    @Test
    void severalWindowsOnOneDayAreAllUsed() {
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 11), opening(14, 16)),
                List.of(), PRICES, 60, 60, LONG_AGO);
        assertEquals(4, slots.size());
    }

    @Test
    void noOpeningHoursMeansNoSlots() {
        assertTrue(SlotCalculator.freeSlots(DAY, ZONE, List.of(), List.of(), PRICES, 60, 60, LONG_AGO).isEmpty());
    }

    @Test
    void anExistingBookingRemovesTheSlotsItOverlaps() {
        // Booked 10:00-11:00, no buffer: 09:00 and 11:00 stay, 10:00 goes.
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(),
                List.of(new TimeRange(at(10), at(11))), 0, PRICES, 60, 60, LONG_AGO);
        assertEquals(2, slots.size());
        assertEquals(LocalTime.of(9, 0), slots.get(0).startTime().toLocalTime());
        assertEquals(LocalTime.of(11, 0), slots.get(1).startTime().toLocalTime());
    }

    @Test
    void theBufferKeepsAGapOnBothSidesOfAnExistingBooking() {
        // Booked 10:00-11:00 plus a 60-minute buffer, so the booking's busy range is 10:00-12:00 (the booking
        // service sends the range with its buffer). A new booking also needs 60 minutes after itself:
        // 09:00-10:00 + buffer reaches 11:00 and collides, so the whole morning is gone.
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 12)), List.of(),
                List.of(new TimeRange(at(10), at(12))), 60, PRICES, 60, 60, LONG_AGO);
        assertTrue(slots.isEmpty());
    }

    @Test
    void aSlotThatEndsExactlyWhereTheBusyRangeStartsIsFreeWithoutABuffer() {
        List<SlotResponse> slots = SlotCalculator.freeSlots(DAY, ZONE, List.of(opening(9, 11)), List.of(),
                List.of(new TimeRange(at(10), at(11))), 0, PRICES, 60, 60, LONG_AGO);
        assertEquals(1, slots.size());
        assertEquals(LocalTime.of(9, 0), slots.get(0).startTime().toLocalTime());
    }
}
