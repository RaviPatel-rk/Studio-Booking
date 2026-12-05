package com.studiobooking.studio.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import com.studiobooking.studio.client.BookingClient;
import com.studiobooking.studio.dto.AvailabilityResponse;
import com.studiobooking.studio.dto.SlotResponse;
import com.studiobooking.studio.entity.AvailabilityRule;
import com.studiobooking.studio.entity.BlockedSlot;
import com.studiobooking.studio.entity.PricingRule;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AvailabilityRuleRepository;
import com.studiobooking.studio.repository.BlockedSlotRepository;
import com.studiobooking.studio.repository.PricingRuleRepository;
import com.studiobooking.studio.util.SlotCalculator;
import com.studiobooking.studio.util.TimeRange;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The free slots of a published studio on one day. Opening hours, blocked periods and prices come from this
 * service's own tables. Existing bookings (holds, paid and completed ones) come from booking-service, and the
 * studio's buffer is kept between them.
 */
@Service
public class AvailabilityService {

    private static final String CURRENCY = "INR";
    private static final int MAX_DAYS_AHEAD = 180;
    private static final int MAX_DURATION_MINUTES = 12 * 60;

    private final PublicStudioService publicStudioService;
    private final AvailabilityRuleRepository availabilityRuleRepository;
    private final BlockedSlotRepository blockedSlotRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final BookingClient bookingClient;

    public AvailabilityService(PublicStudioService publicStudioService,
                               AvailabilityRuleRepository availabilityRuleRepository,
                               BlockedSlotRepository blockedSlotRepository,
                               PricingRuleRepository pricingRuleRepository,
                               BookingClient bookingClient) {
        this.publicStudioService = publicStudioService;
        this.availabilityRuleRepository = availabilityRuleRepository;
        this.blockedSlotRepository = blockedSlotRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.bookingClient = bookingClient;
    }

    /**
     * @param date            the day in the studio's own timezone
     * @param durationMinutes how long the customer wants to book; empty means the studio's shortest booking
     */
    @Transactional(readOnly = true)
    public AvailabilityResponse get(String idOrSlug, LocalDate date, Integer durationMinutes) {
        Studio studio = publicStudioService.findVisible(idOrSlug);
        ZoneId zone = ZoneId.of(studio.getTimezone());
        int duration = durationMinutes != null ? durationMinutes : studio.getMinDurationMinutes();
        validate(studio, date, zone, duration);

        List<AvailabilityRule> dayRules = availabilityRuleRepository
                .findByStudioIdAndDayOfWeekOrderByStartTimeAsc(studio.getId(), date.getDayOfWeek().getValue());
        List<SlotResponse> slots = List.of();
        if (!dayRules.isEmpty()) {
            Instant dayStart = date.atStartOfDay(zone).toInstant();
            Instant dayEnd = date.plusDays(1).atStartOfDay(zone).toInstant();
            List<BlockedSlot> blocked = blockedSlotRepository
                    .findByStudioIdAndStartTimeLessThanAndEndTimeGreaterThan(studio.getId(), dayEnd, dayStart);
            List<PricingRule> prices = pricingRuleRepository.findByStudioId(studio.getId());
            int buffer = studio.getBufferMinutes();
            // A slot at the end of the day can collide through its buffer with a booking early the next day.
            List<TimeRange> bookings = bookingClient.busyRanges(studio.getId(), dayStart,
                    dayEnd.plusSeconds(buffer * 60L));
            slots = SlotCalculator.freeSlots(date, zone, dayRules, blocked, bookings, buffer, prices, duration,
                    studio.getSlotIntervalMinutes(), Instant.now());
        }
        return new AvailabilityResponse(date, zone.getId(), CURRENCY, duration, studio.getSlotIntervalMinutes(), slots);
    }

    private void validate(Studio studio, LocalDate date, ZoneId zone, int duration) {
        LocalDate today = LocalDate.now(zone);
        if (date.isBefore(today) || date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "date must be between today and " + MAX_DAYS_AHEAD + " days ahead");
        }
        if (duration < studio.getMinDurationMinutes() || duration > MAX_DURATION_MINUTES
                || duration % studio.getSlotIntervalMinutes() != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "durationMinutes must be a multiple of "
                    + studio.getSlotIntervalMinutes() + " between " + studio.getMinDurationMinutes()
                    + " and " + MAX_DURATION_MINUTES);
        }
    }
}
