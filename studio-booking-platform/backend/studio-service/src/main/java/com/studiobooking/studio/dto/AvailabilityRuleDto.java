package com.studiobooking.studio.dto;

import java.time.LocalTime;

import com.studiobooking.studio.entity.AvailabilityRule;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** One opening window in the studio's timezone. dayOfWeek: 1 = Monday ... 7 = Sunday. Used for request and response. */
public record AvailabilityRuleDto(
        @NotNull @Min(1) @Max(7) Integer dayOfWeek,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime) {

    public static AvailabilityRuleDto from(AvailabilityRule rule) {
        return new AvailabilityRuleDto(rule.getDayOfWeek(), rule.getStartTime(), rule.getEndTime());
    }
}
