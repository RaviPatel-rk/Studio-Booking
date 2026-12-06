package com.studiobooking.studio.dto;

import java.math.BigDecimal;

import com.studiobooking.studio.entity.AddOnCategory;
import com.studiobooking.studio.entity.PriceUnit;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Admin create/update for an add-on. A null priceAmount means "on request". */
public record AddOnRequest(
        @NotBlank @Size(max = 150) String name,
        @NotNull AddOnCategory category,
        @Size(max = 2000) String description,
        @DecimalMin("0.0") @Digits(integer = 8, fraction = 2) BigDecimal priceAmount,
        @NotNull PriceUnit priceUnit,
        @Size(max = 500) String imageUrl,
        Boolean active,
        Integer displayOrder) {
}
