package com.studiobooking.studio.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Registers an image that is already hosted somewhere (https URL). Uploading the file itself
 * (S3 in the PDF) is not built yet. The first image of a studio becomes the primary one.
 */
public record ImageRequest(
        @NotBlank @Size(max = 2048) @Pattern(regexp = "^https?://\\S+$", message = "must be an http or https URL") String imageUrl,
        @Min(0) Integer displayOrder,
        boolean primary) {
}
