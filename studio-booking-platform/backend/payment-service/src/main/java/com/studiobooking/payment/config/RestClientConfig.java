package com.studiobooking.payment.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;

/**
 * HTTP client used by {@link com.studiobooking.payment.client.BookingClient}.
 * Uses SimpleClientHttpRequestFactory with short timeouts; replace with a pooled client
 * (Apache HttpClient 5) when connection reuse matters under load.
 */
@Configuration
public class RestClientConfig {

    @Bean
    RestTemplate restTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2_000);
        factory.setReadTimeout(5_000);
        return new RestTemplate(factory);
    }
}
