package com.studiobooking.booking.client;

import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Looks up display names in auth-service (internal path, not routed by the gateway).
 * Names are only decoration: if auth-service cannot be reached the map is empty and the screens show the id.
 */
@Component
public class UserClient {

    private static final Logger log = LoggerFactory.getLogger(UserClient.class);

    private final RestClient restClient;

    public UserClient(RestClient.Builder loadBalancedBuilder) {
        this.restClient = loadBalancedBuilder.baseUrl("http://auth-service").build();
    }

    public Map<Long, String> names(Collection<Long> userIds) {
        if (userIds.isEmpty()) {
            return Map.of();
        }
        String ids = userIds.stream().distinct().map(String::valueOf).collect(Collectors.joining(","));
        try {
            Map<Long, String> names = restClient.get()
                    .uri("/internal/v1/users/names?ids={ids}", ids)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<Long, String>>() {
                    });
            return names == null ? Map.of() : names;
        } catch (RestClientException e) {
            log.warn("auth-service not reachable, showing user ids instead of names: {}", e.getMessage());
            return Map.of();
        }
    }
}
