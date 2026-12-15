package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioImage;

/**
 * One row of the public search result. hourlyPrice is the normal price per hour in INR (null while the owner has
 * not set one). avgRating is the average of the visible reviews (0 and reviewCount 0 while there are none).
 */
public record StudioSummary(
        Long id,
        String slug,
        String name,
        String city,
        String state,
        Integer capacity,
        BigDecimal hourlyPrice,
        String primaryImageUrl,
        List<String> categories,
        BigDecimal avgRating,
        int reviewCount) {

    public static StudioSummary from(Studio studio, BigDecimal hourlyPrice) {
        List<String> categories = studio.getCategories().stream().map(Category::getName).sorted().toList();
        return new StudioSummary(studio.getId(), studio.getSlug(), studio.getName(), studio.getCity(),
                studio.getState(), studio.getCapacity(), hourlyPrice, primaryImageUrl(studio), categories,
                studio.getAvgRating(), studio.getReviewCount());
    }

    private static String primaryImageUrl(Studio studio) {
        return studio.getImages().stream()
                .filter(StudioImage::isPrimary)
                .findFirst()
                .or(() -> studio.getImages().stream().min(Comparator.comparingInt(StudioImage::getDisplayOrder)))
                .map(img -> {
                    String url = img.getImageUrl();
                    if ((url == null || url.isBlank()) && img.getId() != null) {
                        return "/api/v1/studios/images/" + img.getId();
                    }
                    return url;
                })
                .orElse(null);
    }
}
