package com.studiobooking.studio.repository;

import java.util.Collection;
import java.util.List;

import com.studiobooking.studio.entity.PricingRule;
import com.studiobooking.studio.entity.PricingRuleType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PricingRuleRepository extends JpaRepository<PricingRule, Long> {

    List<PricingRule> findByStudioId(Long studioId);

    /** One query for a whole page of search results. */
    List<PricingRule> findByStudioIdInAndRuleType(Collection<Long> studioIds, PricingRuleType ruleType);

    void deleteByStudioId(Long studioId);
}
