package com.studiobooking.payment.client;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.studiobooking.payment.exception.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

/**
 * Calls booking-service internal endpoints (not routed through the gateway).
 * Paths are under /internal/v1/bookings (not reachable from outside the cluster).
 */
@Slf4j
@Component
public class BookingClient {

    /**
     * Minimal view of a booking returned by the internal endpoint.
     * Only the fields payment-service actually needs.
     */
    public record BookingSummary(
            Long id,
            Long studioId,
            Long customerId,
            Long ownerId,
            BigDecimal totalAmount,
            String currency,
            String status,
            OffsetDateTime holdExpiresAt
    ) {}

    private final RestTemplate restTemplate;
    private final String bookingServiceUrl;

    public BookingClient(RestTemplate restTemplate,
                         @Value("${app.booking-service.url:http://localhost:8083}") String bookingServiceUrl) {
        this.restTemplate = restTemplate;
        this.bookingServiceUrl = bookingServiceUrl;
    }

    /**
     * Fetch the booking. Returns null if the booking is not found.
     * Throws {@link ApiException} for unexpected errors.
     */
    public BookingSummary getBooking(Long bookingId) {
        try {
            return restTemplate.getForObject(
                    bookingServiceUrl + "/internal/v1/bookings/{id}",
                    BookingSummary.class, bookingId);
        } catch (HttpClientErrorException.NotFound e) {
            return null;
        } catch (RestClientException e) {
            log.error("Failed to reach booking-service: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Booking service unavailable");
        }
    }

    /**
     * Tell booking-service that payment has started. The booking moves from HOLD to PENDING_PAYMENT
     * and receives a longer expiry window. Safe to call more than once.
     */
    public void notifyPaymentStarted(Long bookingId) {
        try {
            restTemplate.postForLocation(
                    bookingServiceUrl + "/internal/v1/bookings/{id}/payment-started",
                    null, bookingId);
        } catch (RestClientException e) {
            log.error("Failed to call payment-started on booking-service: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Booking service unavailable");
        }
    }

    /**
     * Tell booking-service that the payment succeeded. The booking becomes CONFIRMED.
     * Safe to call more than once (webhook retries).
     * Throws 409 if the booking was already cancelled.
     */
    public void confirmBooking(Long bookingId) {
        try {
            restTemplate.postForLocation(
                    bookingServiceUrl + "/internal/v1/bookings/{id}/confirm",
                    null, bookingId);
        } catch (HttpClientErrorException e) {
            log.error("booking-service /confirm returned {}: {}", e.getStatusCode(), e.getMessage());
            throw new ApiException((HttpStatus) e.getStatusCode(), e.getMessage());
        } catch (RestClientException e) {
            log.error("Failed to confirm booking on booking-service: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Booking service unavailable");
        }
    }
}
