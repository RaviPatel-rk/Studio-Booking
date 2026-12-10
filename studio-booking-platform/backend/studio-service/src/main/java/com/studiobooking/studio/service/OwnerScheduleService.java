package com.studiobooking.studio.service;

import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import lombok.extern.slf4j.Slf4j;

import com.studiobooking.studio.dto.AvailabilityRuleDto;
import com.studiobooking.studio.dto.BlockedSlotRequest;
import com.studiobooking.studio.dto.BlockedSlotResponse;
import com.studiobooking.studio.dto.BookingSettings;
import com.studiobooking.studio.dto.PriceBand;
import com.studiobooking.studio.dto.PricingRequest;
import com.studiobooking.studio.dto.PricingResponse;
import com.studiobooking.studio.entity.AvailabilityRule;
import com.studiobooking.studio.entity.BlockedSlot;
import com.studiobooking.studio.entity.PricingRule;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AvailabilityRuleRepository;
import com.studiobooking.studio.repository.BlockedSlotRepository;
import com.studiobooking.studio.repository.PricingRuleRepository;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Text;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * What an owner sets up so customers can book: booking settings, weekly opening hours, blocked periods and
 * prices. A studio that belongs to someone else is reported as "not found", like in OwnerStudioService.
 */
@Slf4j
@Service
public class OwnerScheduleService {

    private final StudioRepository studioRepository;
    private final AvailabilityRuleRepository availabilityRuleRepository;
    private final BlockedSlotRepository blockedSlotRepository;
    private final PricingRuleRepository pricingRuleRepository;

    public OwnerScheduleService(StudioRepository studioRepository,
                                AvailabilityRuleRepository availabilityRuleRepository,
                                BlockedSlotRepository blockedSlotRepository,
                                PricingRuleRepository pricingRuleRepository) {
        this.studioRepository = studioRepository;
        this.availabilityRuleRepository = availabilityRuleRepository;
        this.blockedSlotRepository = blockedSlotRepository;
        this.pricingRuleRepository = pricingRuleRepository;
    }

    // ---- booking settings ----

    @Transactional(readOnly = true)
    public BookingSettings getSettings(Long ownerId, Long studioId) {
        return BookingSettings.from(findOwned(ownerId, studioId));
    }

    /** The shortest booking must be a whole number of slots, otherwise no customer could ever book exactly it. */
    @Transactional
    public BookingSettings updateSettings(Long ownerId, Long studioId, BookingSettings settings) {
        log.info("OwnerScheduleService: updateSettings initiated - ownerId={}, studioId={}", ownerId, studioId);
        if (settings.minDurationMinutes() % settings.slotIntervalMinutes() != 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "minDurationMinutes must be a multiple of slotIntervalMinutes");
        }
        Studio studio = findOwned(ownerId, studioId);
        studio.setSlotIntervalMinutes(settings.slotIntervalMinutes());
        studio.setMinDurationMinutes(settings.minDurationMinutes());
        studio.setBufferMinutes(settings.bufferMinutes());
        log.info("OwnerScheduleService: settings updated successfully - studioId={}, slotInterval={}, minDuration={}, buffer={}",
                studioId, studio.getSlotIntervalMinutes(), studio.getMinDurationMinutes(), studio.getBufferMinutes());
        return BookingSettings.from(studio);
    }

    // ---- weekly opening hours ----

    @Transactional(readOnly = true)
    public List<AvailabilityRuleDto> getAvailabilityRules(Long ownerId, Long studioId) {
        findOwned(ownerId, studioId);
        return availabilityRuleRepository.findByStudioIdOrderByDayOfWeekAscStartTimeAsc(studioId).stream()
                .map(AvailabilityRuleDto::from)
                .toList();
    }

    /** Replaces the whole weekly schedule. Windows on the same day must not overlap. */
    @Transactional
    public List<AvailabilityRuleDto> saveAvailabilityRules(Long ownerId, Long studioId,
                                                           List<AvailabilityRuleDto> rules) {
        log.info("OwnerScheduleService: saveAvailabilityRules initiated - ownerId={}, studioId={}, rulesCount={}",
                ownerId, studioId, rules.size());
        findOwned(ownerId, studioId);
        for (AvailabilityRuleDto rule : rules) {
            if (!rule.startTime().isBefore(rule.endTime())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Opening time must be before closing time");
            }
        }
        requireNoOverlap(rules.stream()
                .map(rule -> new Window(rule.dayOfWeek(), rule.startTime(), rule.endTime()))
                .toList(), "Opening hours overlap on the same day");

        availabilityRuleRepository.deleteByStudioId(studioId);
        availabilityRuleRepository.flush();
        availabilityRuleRepository.saveAll(rules.stream()
                .map(rule -> new AvailabilityRule(studioId, rule.dayOfWeek(), rule.startTime(), rule.endTime()))
                .toList());
        log.info("OwnerScheduleService: weekly availability rules updated successfully for studioId={}", studioId);
        return getAvailabilityRules(ownerId, studioId);
    }

    // ---- blocked periods ----

    /** Only periods that have not ended yet. */
    @Transactional(readOnly = true)
    public List<BlockedSlotResponse> listBlockedSlots(Long ownerId, Long studioId) {
        findOwned(ownerId, studioId);
        return blockedSlotRepository.findByStudioIdAndEndTimeAfterOrderByStartTimeAsc(studioId, Instant.now()).stream()
                .map(BlockedSlotResponse::from)
                .toList();
    }

    /** The times are read on the studio's own clock (its timezone), then stored as exact instants. */
    @Transactional
    public BlockedSlotResponse addBlockedSlot(Long ownerId, Long studioId, BlockedSlotRequest request) {
        log.info("OwnerScheduleService: addBlockedSlot requested - ownerId={}, studioId={}, startTime={}, endTime={}",
                ownerId, studioId, request.startTime(), request.endTime());
        ZoneId zone = ZoneId.of(findOwned(ownerId, studioId).getTimezone());
        Instant start = request.startTime().atZone(zone).toInstant();
        Instant end = request.endTime().atZone(zone).toInstant();
        if (!start.isBefore(end)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Start time must be before end time");
        }
        if (!end.isAfter(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The blocked period must end in the future");
        }
        BlockedSlot saved = blockedSlotRepository.save(new BlockedSlot(studioId, start, end, Text.trimToNull(request.reason())));
        log.info("OwnerScheduleService: blocked period added successfully - blockedSlotId={}, start={}, end={}",
                saved.getId(), saved.getStartTime(), saved.getEndTime());
        return BlockedSlotResponse.from(saved);
    }

    @Transactional
    public void removeBlockedSlot(Long ownerId, Long blockedSlotId) {
        log.info("OwnerScheduleService: removeBlockedSlot requested - ownerId={}, blockedSlotId={}", ownerId, blockedSlotId);
        BlockedSlot slot = blockedSlotRepository.findById(blockedSlotId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Blocked period not found"));
        findOwned(ownerId, slot.getStudioId());
        blockedSlotRepository.delete(slot);
        log.info("OwnerScheduleService: blocked slot removed successfully - blockedSlotId={}", blockedSlotId);
    }

    // ---- prices ----

    @Transactional(readOnly = true)
    public PricingResponse getPricing(Long ownerId, Long studioId) {
        findOwned(ownerId, studioId);
        return PricingResponse.of(pricingRuleRepository.findByStudioId(studioId));
    }

    /** Replaces the whole price list. Bands for the same weekday (or for every day) must not overlap. */
    @Transactional
    public PricingResponse savePricing(Long ownerId, Long studioId, PricingRequest request) {
        log.info("OwnerScheduleService: savePricing initiated - ownerId={}, studioId={}, defaultHourlyPrice={}",
                ownerId, studioId, request.defaultHourlyPrice());
        findOwned(ownerId, studioId);
        List<PriceBand> bands = request.bands() == null ? List.of() : request.bands();
        for (PriceBand band : bands) {
            if (!band.startTime().isBefore(band.endTime())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "A price band must start before it ends");
            }
        }
        requireNoOverlap(bands.stream()
                .map(band -> new Window(band.dayOfWeek(), band.startTime(), band.endTime()))
                .toList(), "Price bands overlap");

        pricingRuleRepository.deleteByStudioId(studioId);
        pricingRuleRepository.flush();
        List<PricingRule> rules = new ArrayList<>();
        rules.add(PricingRule.defaultPrice(studioId, request.defaultHourlyPrice()));
        bands.forEach(band -> rules.add(
                PricingRule.band(studioId, band.dayOfWeek(), band.startTime(), band.endTime(), band.hourlyPrice())));
        pricingRuleRepository.saveAll(rules);
        log.info("OwnerScheduleService: pricing configurations updated successfully for studioId={} with default price={} and {} custom bands",
                studioId, request.defaultHourlyPrice(), bands.size());
        return PricingResponse.of(rules);
    }

    // ---- helpers ----

    private Studio findOwned(Long ownerId, Long studioId) {
        return studioRepository.findById(studioId)
                .filter(studio -> studio.getOwnerId().equals(ownerId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
    }

    /** A time window on one day (day null = every day). Two windows with the same day must not overlap. */
    private record Window(Integer day, LocalTime start, LocalTime end) {
    }

    private static void requireNoOverlap(List<Window> windows, String message) {
        List<Window> sorted = windows.stream()
                .sorted(Comparator.comparing((Window window) -> window.day() == null ? 0 : window.day())
                        .thenComparing(Window::start))
                .toList();
        for (int i = 1; i < sorted.size(); i++) {
            Window previous = sorted.get(i - 1);
            Window current = sorted.get(i);
            if (Objects.equals(previous.day(), current.day()) && current.start().isBefore(previous.end())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, message);
            }
        }
    }
}
