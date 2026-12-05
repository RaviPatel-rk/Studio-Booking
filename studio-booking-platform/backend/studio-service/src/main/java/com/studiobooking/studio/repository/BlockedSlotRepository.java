package com.studiobooking.studio.repository;

import java.time.Instant;
import java.util.List;

import com.studiobooking.studio.entity.BlockedSlot;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BlockedSlotRepository extends JpaRepository<BlockedSlot, Long> {

    /** Blocked periods that have not finished yet (what the owner still cares about). */
    List<BlockedSlot> findByStudioIdAndEndTimeAfterOrderByStartTimeAsc(Long studioId, Instant after);

    /** Blocked periods that overlap the window from..to: they start before it ends and end after it starts. */
    List<BlockedSlot> findByStudioIdAndStartTimeLessThanAndEndTimeGreaterThan(Long studioId, Instant to, Instant from);
}
