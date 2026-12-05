package com.studiobooking.booking.client;

import java.time.Instant;
import java.util.Map;

import com.studiobooking.booking.dto.StudioQuote;
import com.studiobooking.booking.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Asks studio-service whether a period can be booked and what it costs. The prices and opening rules stay in
 * studio-service; this service never copies them.
 */
@Component
public class StudioClient {

    private static final Logger log = LoggerFactory.getLogger(StudioClient.class);

    private final RestClient restClient;

    public StudioClient(RestClient.Builder loadBalancedBuilder) {
        this.restClient = loadBalancedBuilder.baseUrl("http://studio-service").build();
    }

    /**
     * A 4xx answer of studio-service (studio not found, time not available, no price) is passed on with its status
     * and message. Anything else means studio-service is down: 503.
     */
    public StudioQuote quote(Long studioId, Instant start, Instant end) {
        try {
            StudioQuote quote = restClient.get()
                    .uri("/internal/v1/studios/{id}/quote?start={start}&end={end}", studioId, start, end)
                    .retrieve()
                    .body(StudioQuote.class);
            if (quote == null) {
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Studio service returned no answer");
            }
            return quote;
        } catch (HttpClientErrorException e) {
            throw new ApiException(HttpStatus.valueOf(e.getStatusCode().value()), messageOf(e));
        } catch (RestClientException e) {
            log.warn("studio-service call failed: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Studio service is not available, please try again shortly");
        }
    }

    @SuppressWarnings("unchecked")
    private static String messageOf(HttpClientErrorException e) {
        try {
            Map<String, Object> body = e.getResponseBodyAs(Map.class);
            if (body != null && body.get("message") instanceof String message) {
                return message;
            }
        } catch (RuntimeException ignored) {
            // fall through to the generic text
        }
        return "The studio rejected the request";
    }
}
