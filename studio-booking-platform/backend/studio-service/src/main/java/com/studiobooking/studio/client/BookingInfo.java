package com.studiobooking.studio.client;

/** The few booking fields studio-service needs; booking-service sends more and the rest is ignored. */
public record BookingInfo(Long id, Long studioId, Long customerId, String status) {
}
