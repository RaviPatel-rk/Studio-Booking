package com.studiobooking.booking.dto;

import java.time.Instant;

/** A busy period of a studio, buffer included. Studio-service removes slots that collide with it. */
public record BusyRange(Instant start, Instant end) {
}
