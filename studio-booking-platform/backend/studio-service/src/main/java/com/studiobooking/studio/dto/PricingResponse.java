package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

import com.studiobooking.studio.entity.PricingRule;
import com.studiobooking.studio.entity.PricingRuleType;

/** Prices are in INR per hour. defaultHourlyPrice is null while the owner has not set a price. */
public record PricingResponse(BigDecimal defaultHourlyPrice, List<PriceBand> bands) {

    public static PricingResponse of(List<PricingRule> rules) {
        BigDecimal defaultPrice = rules.stream()
                .filter(rule -> rule.getRuleType() == PricingRuleType.DEFAULT)
                .map(PricingRule::getHourlyPrice)
                .findFirst()
                .orElse(null);
        List<PriceBand> bands = rules.stream()
                .filter(rule -> rule.getRuleType() == PricingRuleType.BAND)
                .sorted(Comparator.comparing(PricingRule::getDayOfWeek, Comparator.nullsFirst(Comparator.naturalOrder()))
                        .thenComparing(PricingRule::getStartTime))
                .map(PriceBand::from)
                .toList();
        return new PricingResponse(defaultPrice, bands);
    }
}
