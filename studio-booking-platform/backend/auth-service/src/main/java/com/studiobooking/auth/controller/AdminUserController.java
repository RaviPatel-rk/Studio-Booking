package com.studiobooking.auth.controller;

import com.studiobooking.auth.dto.PageResponse;
import com.studiobooking.auth.dto.UpdateRolesRequest;
import com.studiobooking.auth.dto.UpdateStatusRequest;
import com.studiobooking.auth.dto.UserResponse;
import com.studiobooking.auth.entity.UserStatus;
import com.studiobooking.auth.security.CallerContext;
import com.studiobooking.auth.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The gateway already requires ADMIN for /api/v1/admin/**; the role is checked again here. */
@RestController
@RequestMapping("/api/v1/admin/users")
public class AdminUserController {

    private final UserService userService;

    public AdminUserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public PageResponse<UserResponse> list(@RequestHeader(value = "X-User-Roles", required = false) String roles,
                                           @RequestParam(required = false) UserStatus status,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(roles);
        return userService.list(status, page, size);
    }

    @GetMapping("/{userId}")
    public UserResponse get(@RequestHeader(value = "X-User-Roles", required = false) String roles,
                            @PathVariable Long userId) {
        CallerContext.requireAdmin(roles);
        return userService.get(userId);
    }

    @PatchMapping("/{userId}/status")
    public UserResponse updateStatus(@RequestHeader(value = "X-User-Id", required = false) String adminId,
                                     @RequestHeader(value = "X-User-Roles", required = false) String roles,
                                     @PathVariable Long userId,
                                     @Valid @RequestBody UpdateStatusRequest request) {
        CallerContext.requireAdmin(roles);
        return userService.updateStatus(CallerContext.userId(adminId), userId, request.status());
    }

    @PutMapping("/{userId}/roles")
    public UserResponse updateRoles(@RequestHeader(value = "X-User-Id", required = false) String adminId,
                                    @RequestHeader(value = "X-User-Roles", required = false) String roles,
                                    @PathVariable Long userId,
                                    @Valid @RequestBody UpdateRolesRequest request) {
        CallerContext.requireAdmin(roles);
        return userService.updateRoles(CallerContext.userId(adminId), userId, request.roles());
    }
}
