package com.studiobooking.studio.dto;

import java.util.Comparator;
import java.util.List;

import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioImage;

public record ImageResponse(Long id, String imageUrl, int displayOrder, boolean primary) {

    public static ImageResponse from(StudioImage image) {
        String url = image.getImageUrl();
        if ((url == null || url.isBlank()) && image.getId() != null) {
            url = "/api/v1/studios/images/" + image.getId();
        }
        return new ImageResponse(image.getId(), url, image.getDisplayOrder(), image.isPrimary());
    }

    public static List<ImageResponse> listOf(Studio studio) {
        return studio.getImages().stream()
                .sorted(Comparator.comparingInt(StudioImage::getDisplayOrder))
                .map(ImageResponse::from)
                .toList();
    }
}
