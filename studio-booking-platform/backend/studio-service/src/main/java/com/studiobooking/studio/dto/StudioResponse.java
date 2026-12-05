package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioStatus;

/** Full view for the owner and the admin: everything in {@link StudioDetail} plus owner and moderation fields. */
public record StudioResponse(
        Long id,
        Long ownerId,
        String slug,
        String name,
        String description,
        String addressLine1,
        String addressLine2,
        String city,
        String state,
        String postalCode,
        String country,
        BigDecimal latitude,
        BigDecimal longitude,
        Integer capacity,
        BigDecimal areaSqft,
        String cancellationPolicy,
        String timezone,
        StudioStatus status,
        ApprovalStatus approvalStatus,
        List<CategoryResponse> categories,
        List<AmenityResponse> amenities,
        List<ImageResponse> images,
        Instant createdAt,
        Instant updatedAt) {

    public static StudioResponse from(Studio s) {
        return new StudioResponse(s.getId(), s.getOwnerId(), s.getSlug(), s.getName(), s.getDescription(),
                s.getAddressLine1(), s.getAddressLine2(), s.getCity(), s.getState(), s.getPostalCode(), s.getCountry(),
                s.getLatitude(), s.getLongitude(), s.getCapacity(), s.getAreaSqft(), s.getCancellationPolicy(),
                s.getTimezone(), s.getStatus(), s.getApprovalStatus(), CategoryResponse.listOf(s.getCategories()),
                AmenityResponse.listOf(s.getAmenities()), ImageResponse.listOf(s), s.getCreatedAt(), s.getUpdatedAt());
    }
}
