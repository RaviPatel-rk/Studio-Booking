package com.studiobooking.studio.controller;

import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.ReviewRequest;
import com.studiobooking.studio.dto.ReviewResponse;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Listing is public at the gateway (GET only); writing a review needs a login. */
@RestController
@RequestMapping("/api/v1/studios/{idOrSlug}/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    public PageResponse<ReviewResponse> list(@PathVariable String idOrSlug,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "10") int size) {
        return reviewService.listForStudio(idOrSlug, page, size);
    }

    @PostMapping
    public ResponseEntity<ReviewResponse> create(@RequestHeader(value = "X-User-Id", required = false) String userId,
                                                 @PathVariable String idOrSlug,
                                                 @Valid @RequestBody ReviewRequest request) {
        Long customerId = CallerContext.userId(userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(reviewService.create(customerId, idOrSlug, request));
    }
}
