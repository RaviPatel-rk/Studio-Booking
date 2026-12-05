package com.studiobooking.studio.dto;

import com.studiobooking.studio.entity.StudioStatus;
import jakarta.validation.constraints.NotNull;

/** The owner may set ACTIVE (publish, goes to admin review) or INACTIVE (take down). DRAFT is only the initial state. */
public record StudioStatusRequest(@NotNull StudioStatus status) {
}
