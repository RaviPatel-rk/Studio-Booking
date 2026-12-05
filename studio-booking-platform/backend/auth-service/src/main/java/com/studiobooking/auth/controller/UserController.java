package com.studiobooking.auth.controller;

import com.studiobooking.auth.dto.UpdateProfileRequest;
import com.studiobooking.auth.dto.UserResponse;
import com.studiobooking.auth.security.CallerContext;
import com.studiobooking.auth.service.UserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The gateway has already verified the JWT and set X-User-Id. */
@RestController
@RequestMapping("/api/v1/users/me")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public UserResponse me(@RequestHeader(value = "X-User-Id", required = false) String userId) {
        return userService.getProfile(CallerContext.userId(userId));
    }

    @PutMapping
    public UserResponse update(@RequestHeader(value = "X-User-Id", required = false) String userId,
                               @Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(CallerContext.userId(userId), request);
    }
}
