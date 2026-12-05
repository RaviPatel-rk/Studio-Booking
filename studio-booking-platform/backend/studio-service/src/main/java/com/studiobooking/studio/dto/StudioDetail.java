package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.util.List;

import com.studiobooking.studio.entity.Studio;

/**
 * What anyone may see about a published, approved studio. No owner id, no moderation fields.
 * hourlyPrice is the normal price per hour in INR (null while not set); priceBands lists the different prices
 * for time ranges. booking tells how slots are cut (see the availability endpoint).
 */
public record StudioDetail(
        Long id,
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
        BigDecimal hourlyPrice,
        List<PriceBand> priceBands,
        BookingSettings booking,
        List<CategoryResponse> categories,
        List<AmenityResponse> amenities,
        List<ImageResponse> images) {

    public static StudioDetail from(Studio s, PricingResponse pricing) {
        return new StudioDetail(s.getId(), s.getSlug(), s.getName(), s.getDescription(), s.getAddressLine1(),
                s.getAddressLine2(), s.getCity(), s.getState(), s.getPostalCode(), s.getCountry(), s.getLatitude(),
                s.getLongitude(), s.getCapacity(), s.getAreaSqft(), s.getCancellationPolicy(), s.getTimezone(),
                pricing.defaultHourlyPrice(), pricing.bands(), BookingSettings.from(s),
                CategoryResponse.listOf(s.getCategories()), AmenityResponse.listOf(s.getAmenities()),
                ImageResponse.listOf(s));
    }
}
