package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.AvailabilityRuleDto;
import com.studiobooking.studio.dto.AvailabilityRulesRequest;
import com.studiobooking.studio.dto.BlockedSlotRequest;
import com.studiobooking.studio.dto.BlockedSlotResponse;
import com.studiobooking.studio.dto.BookingSettings;
import com.studiobooking.studio.dto.PricingRequest;
import com.studiobooking.studio.dto.PricingResponse;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.OwnerScheduleService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Opening hours, blocked periods, prices and booking settings of the owner's studios (PDF 8.3 and 8.6).
 * The gateway already requires OWNER for /api/v1/owner/**; the role is checked again here.
 */
@RestController
@RequestMapping("/api/v1/owner")
public class OwnerScheduleController {

    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final OwnerScheduleService service;

    public OwnerScheduleController(OwnerScheduleService service) {
        this.service = service;
    }

    // ---- booking settings ----

    @GetMapping("/studios/{studioId}/booking-settings")
    public BookingSettings getSettings(@RequestHeader(value = USER_ID, required = false) String userId,
                                       @RequestHeader(value = USER_ROLES, required = false) String roles,
                                       @PathVariable Long studioId) {
        return service.getSettings(CallerContext.requireOwner(userId, roles), studioId);
    }

    @PutMapping("/studios/{studioId}/booking-settings")
    public BookingSettings updateSettings(@RequestHeader(value = USER_ID, required = false) String userId,
                                          @RequestHeader(value = USER_ROLES, required = false) String roles,
                                          @PathVariable Long studioId,
                                          @Valid @RequestBody BookingSettings settings) {
        return service.updateSettings(CallerContext.requireOwner(userId, roles), studioId, settings);
    }

    // ---- weekly opening hours ----

    @GetMapping("/studios/{studioId}/availability-rules")
    public List<AvailabilityRuleDto> getRules(@RequestHeader(value = USER_ID, required = false) String userId,
                                              @RequestHeader(value = USER_ROLES, required = false) String roles,
                                              @PathVariable Long studioId) {
        return service.getAvailabilityRules(CallerContext.requireOwner(userId, roles), studioId);
    }

    @PutMapping("/studios/{studioId}/availability-rules")
    public List<AvailabilityRuleDto> saveRules(@RequestHeader(value = USER_ID, required = false) String userId,
                                               @RequestHeader(value = USER_ROLES, required = false) String roles,
                                               @PathVariable Long studioId,
                                               @Valid @RequestBody AvailabilityRulesRequest request) {
        return service.saveAvailabilityRules(CallerContext.requireOwner(userId, roles), studioId, request.rules());
    }

    // ---- blocked periods ----

    @GetMapping("/studios/{studioId}/blocked-slots")
    public List<BlockedSlotResponse> listBlocked(@RequestHeader(value = USER_ID, required = false) String userId,
                                                 @RequestHeader(value = USER_ROLES, required = false) String roles,
                                                 @PathVariable Long studioId) {
        return service.listBlockedSlots(CallerContext.requireOwner(userId, roles), studioId);
    }

    @PostMapping("/studios/{studioId}/blocked-slots")
    public ResponseEntity<BlockedSlotResponse> addBlocked(
            @RequestHeader(value = USER_ID, required = false) String userId,
            @RequestHeader(value = USER_ROLES, required = false) String roles,
            @PathVariable Long studioId,
            @Valid @RequestBody BlockedSlotRequest request) {
        Long ownerId = CallerContext.requireOwner(userId, roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addBlockedSlot(ownerId, studioId, request));
    }

    @DeleteMapping("/blocked-slots/{blockedSlotId}")
    public ResponseEntity<Void> removeBlocked(@RequestHeader(value = USER_ID, required = false) String userId,
                                              @RequestHeader(value = USER_ROLES, required = false) String roles,
                                              @PathVariable Long blockedSlotId) {
        service.removeBlockedSlot(CallerContext.requireOwner(userId, roles), blockedSlotId);
        return ResponseEntity.noContent().build();
    }

    // ---- prices ----

    @GetMapping("/studios/{studioId}/pricing")
    public PricingResponse getPricing(@RequestHeader(value = USER_ID, required = false) String userId,
                                      @RequestHeader(value = USER_ROLES, required = false) String roles,
                                      @PathVariable Long studioId) {
        return service.getPricing(CallerContext.requireOwner(userId, roles), studioId);
    }

    @PutMapping("/studios/{studioId}/pricing")
    public PricingResponse savePricing(@RequestHeader(value = USER_ID, required = false) String userId,
                                       @RequestHeader(value = USER_ROLES, required = false) String roles,
                                       @PathVariable Long studioId,
                                       @Valid @RequestBody PricingRequest request) {
        return service.savePricing(CallerContext.requireOwner(userId, roles), studioId, request);
    }
}
