package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

import com.studiobooking.studio.entity.AddOn;

public record AddOnResponse(Long id, String name, String category, String description,
                            BigDecimal priceAmount, String priceUnit, String imageUrl,
                            boolean active, int displayOrder) {

    public static AddOnResponse from(AddOn addOn) {
        return new AddOnResponse(addOn.getId(), addOn.getName(), addOn.getCategory().name(),
                addOn.getDescription(), addOn.getPriceAmount(), addOn.getPriceUnit().name(),
                addOn.getImageUrl(), addOn.isActive(), addOn.getDisplayOrder());
    }

    public static List<AddOnResponse> listOf(Collection<AddOn> addOns) {
        return addOns.stream().map(AddOnResponse::from).toList();
    }
}
