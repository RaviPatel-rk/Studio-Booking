package com.studiobooking.studio.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * An hourly price. A DEFAULT rule has no day or times. A BAND rule has a start and end time (end is excluded)
 * and may be limited to one weekday (1 = Monday ... 7 = Sunday).
 */
@Entity
@Table(name = "pricing_rules")
public class PricingRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "studio_id", nullable = false, updatable = false)
    private Long studioId;

    @Enumerated(EnumType.STRING)
    @Column(name = "rule_type", nullable = false, length = 30)
    private PricingRuleType ruleType;

    @Column(name = "day_of_week")
    private Integer dayOfWeek;

    @Column(name = "start_time")
    private LocalTime startTime;

    @Column(name = "end_time")
    private LocalTime endTime;

    @Column(name = "hourly_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourlyPrice;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected PricingRule() {
    }

    private PricingRule(Long studioId, PricingRuleType ruleType, Integer dayOfWeek, LocalTime startTime,
                        LocalTime endTime, BigDecimal hourlyPrice) {
        this.studioId = studioId;
        this.ruleType = ruleType;
        this.dayOfWeek = dayOfWeek;
        this.startTime = startTime;
        this.endTime = endTime;
        this.hourlyPrice = hourlyPrice;
    }

    public static PricingRule defaultPrice(Long studioId, BigDecimal hourlyPrice) {
        return new PricingRule(studioId, PricingRuleType.DEFAULT, null, null, null, hourlyPrice);
    }

    public static PricingRule band(Long studioId, Integer dayOfWeek, LocalTime startTime, LocalTime endTime,
                                   BigDecimal hourlyPrice) {
        return new PricingRule(studioId, PricingRuleType.BAND, dayOfWeek, startTime, endTime, hourlyPrice);
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getStudioId() {
        return studioId;
    }

    public PricingRuleType getRuleType() {
        return ruleType;
    }

    public Integer getDayOfWeek() {
        return dayOfWeek;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public BigDecimal getHourlyPrice() {
        return hourlyPrice;
    }
}
