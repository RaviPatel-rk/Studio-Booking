package com.studiobooking.studio.client;

import java.time.Instant;
import java.util.List;

import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.util.TimeRange;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Asks booking-service which periods of a studio are already taken. The internal path is not routed by the
 * api-gateway, so only services can call it.
 *
 * If booking-service cannot be reached the list is empty: the customer may then see a slot that is really taken, but
 * the booking-service database constraint still refuses the double booking, so nothing is booked twice.
 */
@Component
public class BookingClient {

    private static final Logger log = LoggerFactory.getLogger(BookingClient.class);

    private final RestClient restClient;

    public BookingClient(RestClient.Builder loadBalancedBuilder) {
        this.restClient = loadBalancedBuilder.baseUrl("http://booking-service").build();
    }

    /** Booked periods (buffer included) of one studio that overlap from..to. */
    public List<TimeRange> busyRanges(Long studioId, Instant from, Instant to) {
        try {
            List<TimeRange> ranges = restClient.get()
                    .uri("/internal/v1/bookings/busy?studioId={studioId}&from={from}&to={to}", studioId, from, to)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<TimeRange>>() {
                    });
            return ranges == null ? List.of() : ranges;
        } catch (RestClientException e) {
            log.warn("booking-service not reachable, showing slots without existing bookings: {}", e.getMessage());
            return List.of();
        }
    }

    /**
     * One booking, used to check that a review comes from the customer of a completed booking. Unlike busyRanges,
     * a failure is not hidden: the review is refused (404 for an unknown booking, 503 if booking-service is down).
     */
    public BookingInfo getBooking(Long bookingId) {
        try {
            BookingInfo info = restClient.get()
                    .uri("/internal/v1/bookings/{id}", bookingId)
                    .retrieve()
                    .body(BookingInfo.class);
            if (info == null) {
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Booking service returned no answer");
            }
            return info;
        } catch (HttpClientErrorException.NotFound e) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Booking not found");
        } catch (RestClientException e) {
            log.warn("booking-service call failed: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Booking service is not available, please try again shortly");
        }
    }
}
