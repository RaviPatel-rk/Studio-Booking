package com.studiobooking.studio.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import com.studiobooking.studio.entity.PricingRule;
import org.junit.jupiter.api.Test;

class PriceCalculatorTest {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    // 2026-12-07 is a Monday (day 1).
    private static final ZonedDateTime MONDAY_10 = ZonedDateTime.of(2026, 12, 7, 10, 0, 0, 0, ZONE);

    private static BigDecimal rupees(String value) {
        return new BigDecimal(value);
    }

    private static PricingRule normal(String price) {
        return PricingRule.defaultPrice(1L, rupees(price));
    }

    private static PricingRule band(Integer day, int fromHour, int toHour, String price) {
        return PricingRule.band(1L, day, LocalTime.of(fromHour, 0), LocalTime.of(toHour, 0), rupees(price));
    }

    @Test
    void usesTheDefaultPriceWhenThereIsNoBand() {
        assertEquals(rupees("3000.00"), PriceCalculator.price(List.of(normal("1500")), MONDAY_10, 120));
    }

    @Test
    void chargesPartOfAnHourByTheMinute() {
        assertEquals(rupees("750.00"), PriceCalculator.price(List.of(normal("1500")), MONDAY_10, 30));
    }

    @Test
    void returnsNullWhenTheOwnerHasNotSetAPrice() {
        assertNull(PriceCalculator.price(List.of(), MONDAY_10, 60));
    }

    @Test
    void aBookingThatCrossesIntoABandPaysEachPartAtItsOwnPrice() {
        // 10:00-12:00 booking, band 11:00-13:00 at 2000: one hour at 1500 plus one hour at 2000.
        List<PricingRule> rules = List.of(normal("1500"), band(null, 11, 13, "2000"));
        assertEquals(rupees("3500.00"), PriceCalculator.price(rules, MONDAY_10, 120));
    }

    @Test
    void theEndOfABandIsNotPartOfTheBand() {
        // Band 10:00-11:00: a booking from 11:00 pays the default price.
        List<PricingRule> rules = List.of(normal("1500"), band(null, 10, 11, "2000"));
        assertEquals(rupees("1500.00"), PriceCalculator.price(rules, MONDAY_10.plusHours(1), 60));
    }

    @Test
    void aBandForOneWeekdayBeatsABandForEveryDay() {
        List<PricingRule> rules = List.of(normal("1500"), band(null, 10, 12, "2000"), band(1, 10, 12, "2500"));
        assertEquals(rupees("2500.00"), PriceCalculator.price(rules, MONDAY_10, 60));
    }

    @Test
    void aBandForAnotherWeekdayIsIgnored() {
        List<PricingRule> rules = List.of(normal("1500"), band(2, 10, 12, "2500"));
        assertEquals(rupees("1500.00"), PriceCalculator.price(rules, MONDAY_10, 60));
    }
}
