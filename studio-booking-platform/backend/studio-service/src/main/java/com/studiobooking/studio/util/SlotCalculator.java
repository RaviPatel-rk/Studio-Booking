package com.studiobooking.studio.util;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

import com.studiobooking.studio.dto.SlotResponse;
import com.studiobooking.studio.entity.AvailabilityRule;
import com.studiobooking.studio.entity.BlockedSlot;
import com.studiobooking.studio.entity.PricingRule;

/**
 * Works out which slots of one day can be booked. A slot starts every {@code intervalMinutes} inside an opening
 * window and must end inside the same window. Slots in the past, slots that overlap a blocked period and slots that
 * collide with an existing booking are left out.
 *
 * Existing bookings come from booking-service as {@link TimeRange}s that already include the buffer after them. A
 * new booking also needs the buffer after itself, so a slot collides when {@code start < busy.end} and
 * {@code end + buffer > busy.start}. This is the same rule as the booking-service database constraint.
 */
public final class SlotCalculator {

    private SlotCalculator() {
    }

    /** Without existing bookings. {@code dayRules} are the opening windows of that weekday, earliest first. */
    public static List<SlotResponse> freeSlots(LocalDate date, ZoneId zone, List<AvailabilityRule> dayRules,
                                               List<BlockedSlot> blocked, List<PricingRule> prices,
                                               int durationMinutes, int intervalMinutes, Instant now) {
        return freeSlots(date, zone, dayRules, blocked, List.of(), 0, prices, durationMinutes, intervalMinutes, now);
    }

    public static List<SlotResponse> freeSlots(LocalDate date, ZoneId zone, List<AvailabilityRule> dayRules,
                                               List<BlockedSlot> blocked, List<TimeRange> bookings,
                                               int bufferMinutes, List<PricingRule> prices,
                                               int durationMinutes, int intervalMinutes, Instant now) {
        List<SlotResponse> slots = new ArrayList<>();
        for (AvailabilityRule rule : dayRules) {
            ZonedDateTime windowEnd = date.atTime(rule.getEndTime()).atZone(zone);
            ZonedDateTime start = date.atTime(rule.getStartTime()).atZone(zone);
            while (!start.plusMinutes(durationMinutes).isAfter(windowEnd)) {
                ZonedDateTime end = start.plusMinutes(durationMinutes);
                if (start.toInstant().isAfter(now)
                        && !isBlocked(blocked, start.toInstant(), end.toInstant())
                        && !isTaken(bookings, start.toInstant(), end.toInstant().plusSeconds(bufferMinutes * 60L))) {
                    slots.add(new SlotResponse(start.toOffsetDateTime(), end.toOffsetDateTime(),
                            PriceCalculator.price(prices, start, durationMinutes)));
                }
                start = start.plusMinutes(intervalMinutes);
            }
        }
        return slots;
    }

    /** Two periods overlap when each starts before the other ends. Touching ends do not overlap. */
    private static boolean isBlocked(List<BlockedSlot> blocked, Instant start, Instant end) {
        return blocked.stream()
                .anyMatch(slot -> slot.getStartTime().isBefore(end) && slot.getEndTime().isAfter(start));
    }

    /** {@code endWithBuffer} is the slot's end plus the studio's buffer. */
    private static boolean isTaken(List<TimeRange> bookings, Instant start, Instant endWithBuffer) {
        return bookings.stream()
                .anyMatch(range -> range.start().isBefore(endWithBuffer) && range.end().isAfter(start));
    }
}
