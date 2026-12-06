package com.studiobooking.studio.dto;

import com.studiobooking.studio.entity.EnquiryStatus;
import jakarta.validation.constraints.NotNull;

public record EnquiryStatusRequest(@NotNull EnquiryStatus status) {
}
