package com.studiobooking.studio.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The whole weekly schedule. Saving replaces every existing rule; an empty list closes the studio. */
public record AvailabilityRulesRequest(@NotNull @Size(max = 50) @Valid List<AvailabilityRuleDto> rules) {
}
