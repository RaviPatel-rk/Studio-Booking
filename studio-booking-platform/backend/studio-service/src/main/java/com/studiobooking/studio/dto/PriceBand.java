package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.time.LocalTime;

import com.studiobooking.studio.entity.PricingRule;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * A different hourly price for a time range (end excluded). dayOfWeek is optional: 1 = Monday ... 7 = Sunday,
 * empty means every day. A band for one weekday wins over a band for every day. Used for request and response.
 */
public record PriceBand(
        @Min(1) @Max(7) Integer dayOfWeek,
        @NotNull LocalTime startTime,
        @NotNull LocalTime endTime,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal hourlyPrice) {

    public static PriceBand from(PricingRule rule) {
        return new PriceBand(rule.getDayOfWeek(), rule.getStartTime(), rule.getEndTime(), rule.getHourlyPrice());
    }
}
