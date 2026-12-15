package com.studiobooking.studio.dto;

import java.time.Instant;

import com.studiobooking.studio.entity.Review;
import com.studiobooking.studio.entity.ReviewStatus;

/** A review as the API shows it. studioName is filled for the admin list, customerName when it could be looked up. */
public record ReviewResponse(
        Long id,
        Long studioId,
        String studioName,
        Long bookingId,
        Long customerId,
        String customerName,
        int rating,
        String comment,
        ReviewStatus status,
        Instant createdAt) {

    public static ReviewResponse from(Review r, String studioName, String customerName) {
        return new ReviewResponse(r.getId(), r.getStudioId(), studioName, r.getBookingId(), r.getCustomerId(),
                customerName, r.getRating(), r.getComment(), r.getStatus(), r.getCreatedAt());
    }
}
