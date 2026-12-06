package com.studiobooking.studio.controller;

import java.util.Map;

import com.studiobooking.studio.dto.EnquiryResponse;
import com.studiobooking.studio.dto.EnquiryStatusRequest;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.entity.EnquiryStatus;
import com.studiobooking.studio.entity.EnquiryType;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.EnquiryService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Live-location and add-on enquiries for the admin panel. The role is checked again behind the gateway. */
@RestController
@RequestMapping("/api/v1/admin/enquiries")
public class AdminEnquiryController {

    private static final String USER_ROLES = "X-User-Roles";

    private final EnquiryService service;

    public AdminEnquiryController(EnquiryService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<EnquiryResponse> list(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                              @RequestParam(required = false) EnquiryStatus status,
                                              @RequestParam(required = false) EnquiryType type,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(roles);
        return service.adminList(status, type, page, size);
    }

    /** A small summary for the menu badge: how many are still NEW. */
    @GetMapping("/summary")
    public Map<String, Long> summary(@RequestHeader(value = USER_ROLES, required = false) String roles) {
        CallerContext.requireAdmin(roles);
        return Map.of("newCount", service.countNew());
    }

    @PatchMapping("/{id}/status")
    public EnquiryResponse updateStatus(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                        @PathVariable Long id,
                                        @Valid @RequestBody EnquiryStatusRequest request) {
        CallerContext.requireAdmin(roles);
        return service.updateStatus(id, request.status());
    }
}
