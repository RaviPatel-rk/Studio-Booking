package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.util.Set;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Used for both create and update (update replaces every field).
 * Country defaults to India and timezone to Asia/Kolkata when left empty.
 * Latitude and longitude must be given together or not at all.
 */
public record StudioRequest(
        @NotBlank @Size(max = 200) String name,
        @Size(max = 5000) String description,
        @Size(max = 255) String addressLine1,
        @Size(max = 255) String addressLine2,
        @NotBlank @Size(max = 100) String city,
        @NotBlank @Size(max = 100) String state,
        @Pattern(regexp = "^[0-9A-Za-z -]{3,10}$", message = "must be 3-10 letters, digits, spaces or dashes") String postalCode,
        @Size(max = 100) String country,
        @DecimalMin("-90.0") @DecimalMax("90.0") @Digits(integer = 3, fraction = 7) BigDecimal latitude,
        @DecimalMin("-180.0") @DecimalMax("180.0") @Digits(integer = 3, fraction = 7) BigDecimal longitude,
        @Min(1) Integer capacity,
        @DecimalMin(value = "0.0", inclusive = false) @Digits(integer = 8, fraction = 2) BigDecimal areaSqft,
        @Size(max = 5000) String cancellationPolicy,
        @Size(max = 50) String timezone,
        @NotEmpty(message = "at least one category is required") @Size(max = 10) Set<Long> categoryIds,
        @Size(max = 50) Set<Long> amenityIds) {
}
