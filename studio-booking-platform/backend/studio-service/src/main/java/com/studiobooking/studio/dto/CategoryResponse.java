package com.studiobooking.studio.dto;

import java.util.Collection;
import java.util.Comparator;
import java.util.List;

import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.CategoryStatus;

public record CategoryResponse(Long id, String name, String description, CategoryStatus status) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getDescription(), category.getStatus());
    }

    public static List<CategoryResponse> listOf(Collection<Category> categories) {
        return categories.stream()
                .sorted(Comparator.comparing(Category::getName))
                .map(CategoryResponse::from)
                .toList();
    }
}
