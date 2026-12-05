package com.studiobooking.studio.dto;

import java.util.Collection;
import java.util.Comparator;
import java.util.List;

import com.studiobooking.studio.entity.Amenity;

public record AmenityResponse(Long id, String name) {

    public static AmenityResponse from(Amenity amenity) {
        return new AmenityResponse(amenity.getId(), amenity.getName());
    }

    public static List<AmenityResponse> listOf(Collection<Amenity> amenities) {
        return amenities.stream()
                .sorted(Comparator.comparing(Amenity::getName))
                .map(AmenityResponse::from)
                .toList();
    }
}
