package com.studiobooking.studio.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import com.studiobooking.studio.entity.Enquiry;

/** Admin-facing view of an enquiry. */
public record EnquiryResponse(Long id, String type, String status, String contactName, String contactPhone,
                              String contactEmail, Long userId, String city, String locationType,
                              LocalDate startDate, LocalDate endDate, String budget, Long studioId,
                              String message, List<AddOnResponse> addOns, Instant createdAt) {

    public static EnquiryResponse from(Enquiry e) {
        return new EnquiryResponse(e.getId(), e.getType().name(), e.getStatus().name(), e.getContactName(),
                e.getContactPhone(), e.getContactEmail(), e.getUserId(), e.getCity(), e.getLocationType(),
                e.getStartDate(), e.getEndDate(), e.getBudget(), e.getStudioId(), e.getMessage(),
                AddOnResponse.listOf(e.getAddOns()), e.getCreatedAt());
    }
}
