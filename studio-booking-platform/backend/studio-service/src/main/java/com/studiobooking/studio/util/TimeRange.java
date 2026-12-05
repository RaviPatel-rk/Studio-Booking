package com.studiobooking.studio.util;

import java.time.Instant;

/** A period during which something else already occupies the studio (an existing booking including its buffer). */
public record TimeRange(Instant start, Instant end) {
}
