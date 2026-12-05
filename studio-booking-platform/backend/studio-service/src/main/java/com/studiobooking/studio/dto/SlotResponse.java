package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/** One bookable slot. Times use the studio's offset. price is null while the studio has no price set. */
public record SlotResponse(OffsetDateTime startTime, OffsetDateTime endTime, BigDecimal price) {
}
