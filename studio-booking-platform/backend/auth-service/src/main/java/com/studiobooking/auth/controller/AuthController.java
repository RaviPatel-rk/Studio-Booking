package com.studiobooking.auth.controller;

import com.studiobooking.auth.dto.AuthResponse;
import com.studiobooking.auth.dto.LoginRequest;
import com.studiobooking.auth.dto.OtpSendRequest;
import com.studiobooking.auth.dto.OtpVerifyRequest;
import com.studiobooking.auth.dto.PasswordResetRequest;
import com.studiobooking.auth.dto.RefreshRequest;
import com.studiobooking.auth.dto.RegisterRequest;
import com.studiobooking.auth.dto.UserResponse;
import com.studiobooking.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public at the gateway (/api/v1/auth/**), so none of these endpoints rely on identity headers. */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshRequest request) {
        authService.logout(request.refreshToken());
        return ResponseEntity.noContent().build();
    }

    /** Always 202, whether or not the account exists. */
    @PostMapping("/otp/send")
    public ResponseEntity<Void> sendOtp(@Valid @RequestBody OtpSendRequest request) {
        authService.sendOtp(request.target());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/otp/verify")
    public UserResponse verifyOtp(@Valid @RequestBody OtpVerifyRequest request) {
        return authService.verifyOtp(request);
    }

    /** Sends the reset code. Same behaviour as /otp/send. */
    @PostMapping("/password/forgot")
    public ResponseEntity<Void> forgotPassword(@Valid @RequestBody OtpSendRequest request) {
        authService.sendOtp(request.target());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/password/reset")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody PasswordResetRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }
}
