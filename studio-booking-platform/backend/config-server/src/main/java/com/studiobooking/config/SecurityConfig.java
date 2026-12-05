package com.studiobooking.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Security is switched off for now: every endpoint is open, so clients need no username or password.
 * Config files hold the JWT key and database password, so before any shared or real environment turn it
 * back on: require HTTP Basic here (see git history) and give every client spring.cloud.config.username
 * and password again.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(requests -> requests.anyRequest().permitAll())
                .build();
    }
}
