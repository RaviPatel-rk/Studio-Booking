package com.studiobooking.studio.entity;

public enum PricingRuleType {
    /** The normal hourly price. A studio has at most one. */
    DEFAULT,
    /** A different hourly price for a time range, optionally only on one weekday. */
    BAND
}
