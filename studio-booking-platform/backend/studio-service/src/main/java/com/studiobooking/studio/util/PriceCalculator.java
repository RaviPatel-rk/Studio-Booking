package com.studiobooking.studio.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;

import com.studiobooking.studio.entity.PricingRule;
import com.studiobooking.studio.entity.PricingRuleType;

/**
 * Prices a booking by looking at every minute of it: each minute costs the hourly price that applies at that
 * moment, divided by 60. So a booking that crosses from the normal price into a band is charged fairly.
 * For one minute the price is chosen in this order: band for that weekday, band for every day, default price.
 */
public final class PriceCalculator {

    private PriceCalculator() {
    }

    /** Returns null when no price applies (the studio has no default price), otherwise the price in rupees. */
    public static BigDecimal price(List<PricingRule> rules, ZonedDateTime start, int minutes) {
        BigDecimal total = BigDecimal.ZERO;
        ZonedDateTime minute = start;
        for (int i = 0; i < minutes; i++) {
            BigDecimal hourly = hourlyPriceAt(rules, minute);
            if (hourly == null) {
                return null;
            }
            total = total.add(hourly);
            minute = minute.plusMinutes(1);
        }
        return total.divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
    }

    static BigDecimal hourlyPriceAt(List<PricingRule> rules, ZonedDateTime moment) {
        LocalTime time = moment.toLocalTime();
        int day = moment.getDayOfWeek().getValue();
        BigDecimal weekdayBand = null;
        BigDecimal everyDayBand = null;
        BigDecimal defaultPrice = null;

        for (PricingRule rule : rules) {
            if (rule.getRuleType() == PricingRuleType.DEFAULT) {
                defaultPrice = rule.getHourlyPrice();
            } else if (!time.isBefore(rule.getStartTime()) && time.isBefore(rule.getEndTime())) {
                if (rule.getDayOfWeek() == null) {
                    everyDayBand = rule.getHourlyPrice();
                } else if (rule.getDayOfWeek() == day) {
                    weekdayBand = rule.getHourlyPrice();
                }
            }
        }
        if (weekdayBand != null) {
            return weekdayBand;
        }
        return everyDayBand != null ? everyDayBand : defaultPrice;
    }
}
