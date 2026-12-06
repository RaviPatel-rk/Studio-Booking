package com.studiobooking.gateway.config;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class GatewayRoutesConfig {

    @Bean
    RouteLocator routes(RouteLocatorBuilder builder) {
        return builder.routes()
                .route("auth-service", r -> r
                        .path("/api/v1/auth/**", "/api/v1/users/me", "/api/v1/admin/users/**")
                        .uri("lb://auth-service"))
                .route("studio-service", r -> r
                        .path("/api/v1/studios/**", "/api/v1/owner/studios/**",
                                "/api/v1/categories/**", "/api/v1/amenities/**",
                                "/api/v1/admin/studios/**", "/api/v1/admin/categories/**",
                                "/api/v1/admin/amenities/**",
                                // Add-on catalogue, and the live-location / add-on enquiries it feeds.
                                "/api/v1/add-ons/**", "/api/v1/enquiries/**",
                                "/api/v1/admin/add-ons/**", "/api/v1/admin/enquiries/**",
                                // Pricing, availability rules and booking settings live under /owner/studios/{id}/.
                                // Only removing a blocked period has its own path (PDF 8.3).
                                "/api/v1/owner/blocked-slots/**")
                        .uri("lb://studio-service"))
                .route("booking-service", r -> r
                        .path("/api/v1/bookings/**", "/api/v1/owner/bookings/**", "/api/v1/users/me/bookings",
                                "/api/v1/admin/bookings/**",
                                // Owner alerts when a studio is booked or cancelled; built from booking events.
                                "/api/v1/owner/notifications/**",
                                // Planned: owner dashboard metrics and calendar are built from bookings.
                                "/api/v1/owner/dashboard", "/api/v1/owner/calendar")
                        .uri("lb://booking-service"))
                .route("payment-service", r -> r
                        .path("/api/v1/payments/**", "/api/v1/admin/payments/**",
                                // Planned: money views live with the payments.
                                "/api/v1/owner/earnings", "/api/v1/owner/payouts",
                                "/api/v1/admin/reports/**")
                        .uri("lb://payment-service"))
                .build();
    }
}
