package com.studiobooking.studio.controller;

import java.time.Instant;

import com.studiobooking.studio.dto.BookingQuote;
import com.studiobooking.studio.service.BookingQuoteService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Service-to-service only. The api-gateway has no route for /internal, so browsers cannot reach it. It must stay
 * that way: there is no login check here.
 */
@RestController
@RequestMapping("/internal/v1/studios")
public class InternalStudioController {

    private final BookingQuoteService quoteService;

    public InternalStudioController(BookingQuoteService quoteService) {
        this.quoteService = quoteService;
    }

    /** Example: /internal/v1/studios/7/quote?start=2026-12-05T04:30:00Z&end=2026-12-05T06:30:00Z */
    @GetMapping("/{studioId}/quote")
    public BookingQuote quote(@PathVariable Long studioId,
                              @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant start,
                              @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant end) {
        return quoteService.quote(studioId, start, end);
    }
}
