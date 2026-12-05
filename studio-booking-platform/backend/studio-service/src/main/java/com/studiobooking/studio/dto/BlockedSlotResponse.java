package com.studiobooking.studio.dto;

import java.time.Instant;

import com.studiobooking.studio.entity.BlockedSlot;

public record BlockedSlotResponse(Long id, Instant startTime, Instant endTime, String reason) {

    public static BlockedSlotResponse from(BlockedSlot slot) {
        return new BlockedSlotResponse(slot.getId(), slot.getStartTime(), slot.getEndTime(), slot.getReason());
    }
}
