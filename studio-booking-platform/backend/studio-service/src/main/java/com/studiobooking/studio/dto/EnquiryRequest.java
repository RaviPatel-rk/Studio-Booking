package com.studiobooking.studio.dto;

import java.time.LocalDate;
import java.util.List;

import com.studiobooking.studio.entity.EnquiryType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A visitor's enquiry. Submittable by guests, so only contact details and the type are always required; the service
 * applies the extra rules per type (a live location needs a location type; an add-on enquiry needs at least one
 * add-on). `addOnIds` is ignored for a LIVE_LOCATION enquiry.
 */
public record EnquiryRequest(
        @NotNull EnquiryType type,
        @NotBlank @Size(max = 150) String contactName,
        @NotBlank @Pattern(regexp = "^[0-9+\\-\\s]{7,20}$", message = "Enter a valid phone number") String contactPhone,
        @Email @Size(max = 200) String contactEmail,
        @Size(max = 120) String city,
        @Size(max = 120) String locationType,
        LocalDate startDate,
        LocalDate endDate,
        @Size(max = 80) String budget,
        Long studioId,
        @Size(max = 2000) String message,
        List<Long> addOnIds) {
}
