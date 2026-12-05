package com.studiobooking.studio.service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import com.studiobooking.studio.dto.BookingQuote;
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
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Answers booking-service when it creates a booking: is this exact period a valid slot of this studio, and what
 * does it cost? The check reuses {@link SlotCalculator}, so a period is accepted only when the public availability
 * list would offer it. Existing bookings are not checked here: booking-service does that (and its database
 * constraint has the last word).
 */
@Service
public class BookingQuoteService {

    private static final String CURRENCY = "INR";
    private static final int MAX_DAYS_AHEAD = 180;
    private static final int MAX_DURATION_MINUTES = 12 * 60;

    private final PublicStudioService publicStudioService;
    private final AvailabilityRuleRepository availabilityRuleRepository;
    private final BlockedSlotRepository blockedSlotRepository;
    private final PricingRuleRepository pricingRuleRepository;

    public BookingQuoteService(PublicStudioService publicStudioService,
                               AvailabilityRuleRepository availabilityRuleRepository,
                               BlockedSlotRepository blockedSlotRepository,
                               PricingRuleRepository pricingRuleRepository) {
        this.publicStudioService = publicStudioService;
        this.availabilityRuleRepository = availabilityRuleRepository;
        this.blockedSlotRepository = blockedSlotRepository;
        this.pricingRuleRepository = pricingRuleRepository;
    }

    @Transactional(readOnly = true)
    public BookingQuote quote(Long studioId, Instant start, Instant end) {
        Studio studio = publicStudioService.findVisible(String.valueOf(studioId));
        ZoneId zone = ZoneId.of(studio.getTimezone());

        long minutes = Duration.between(start, end).toMinutes();
        if (!end.isAfter(start) || Duration.between(start, end).toSeconds() % 60 != 0
                || minutes < studio.getMinDurationMinutes() || minutes > MAX_DURATION_MINUTES
                || minutes % studio.getSlotIntervalMinutes() != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The booking length must be a multiple of "
                    + studio.getSlotIntervalMinutes() + " minutes between " + studio.getMinDurationMinutes()
                    + " and " + MAX_DURATION_MINUTES);
        }

        LocalDate date = start.atZone(zone).toLocalDate();
        LocalDate today = LocalDate.now(zone);
        if (date.isBefore(today) || date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "The booking must start between today and " + MAX_DAYS_AHEAD + " days ahead");
        }

        List<AvailabilityRule> dayRules = availabilityRuleRepository
                .findByStudioIdAndDayOfWeekOrderByStartTimeAsc(studio.getId(), date.getDayOfWeek().getValue());
        List<BlockedSlot> blocked = blockedSlotRepository.findByStudioIdAndStartTimeLessThanAndEndTimeGreaterThan(
                studio.getId(), date.plusDays(1).atStartOfDay(zone).toInstant(), date.atStartOfDay(zone).toInstant());
        List<PricingRule> prices = pricingRuleRepository.findByStudioId(studio.getId());

        SlotResponse slot = SlotCalculator.freeSlots(date, zone, dayRules, blocked, prices, (int) minutes,
                        studio.getSlotIntervalMinutes(), Instant.now())
                .stream()
                .filter(candidate -> candidate.startTime().toInstant().equals(start))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT,
                        "That time is not available at this studio"));
        if (slot.price() == null) {
            throw new ApiException(HttpStatus.CONFLICT, "The studio has not set a price yet");
        }
        return new BookingQuote(studio.getId(), studio.getName(), studio.getOwnerId(), studio.getTimezone(),
                studio.getBufferMinutes(), CURRENCY, slot.price());
    }
}
