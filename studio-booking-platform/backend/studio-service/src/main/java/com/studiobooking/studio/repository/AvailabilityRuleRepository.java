package com.studiobooking.studio.repository;

import java.util.List;

import com.studiobooking.studio.entity.AvailabilityRule;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AvailabilityRuleRepository extends JpaRepository<AvailabilityRule, Long> {

    List<AvailabilityRule> findByStudioIdOrderByDayOfWeekAscStartTimeAsc(Long studioId);

    List<AvailabilityRule> findByStudioIdAndDayOfWeekOrderByStartTimeAsc(Long studioId, int dayOfWeek);

    void deleteByStudioId(Long studioId);
}
