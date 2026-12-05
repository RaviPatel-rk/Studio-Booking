package com.studiobooking.studio.controller;

import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioResponse;
import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.AdminStudioService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The gateway already requires ADMIN for /api/v1/admin/**; the role is checked again here. */
@RestController
@RequestMapping("/api/v1/admin/studios")
public class AdminStudioController {

    private static final String USER_ROLES = "X-User-Roles";

    private final AdminStudioService service;

    public AdminStudioController(AdminStudioService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<StudioResponse> list(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                             @RequestParam(required = false) ApprovalStatus approvalStatus,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(roles);
        return service.list(approvalStatus, page, size);
    }

    @GetMapping("/pending")
    public PageResponse<StudioResponse> pending(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(roles);
        return service.pending(page, size);
    }

    @GetMapping("/{studioId}")
    public StudioResponse get(@RequestHeader(value = USER_ROLES, required = false) String roles,
                              @PathVariable Long studioId) {
        CallerContext.requireAdmin(roles);
        return service.get(studioId);
    }

    @PatchMapping("/{studioId}/approve")
    public StudioResponse approve(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                  @PathVariable Long studioId) {
        CallerContext.requireAdmin(roles);
        return service.approve(studioId);
    }

    @PatchMapping("/{studioId}/reject")
    public StudioResponse reject(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                 @PathVariable Long studioId) {
        CallerContext.requireAdmin(roles);
        return service.reject(studioId);
    }
}
