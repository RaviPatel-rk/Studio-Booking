package com.studiobooking.studio.controller;

import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.ReviewResponse;
import com.studiobooking.studio.dto.ReviewStatusRequest;
import com.studiobooking.studio.entity.ReviewStatus;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The gateway already requires ADMIN for /api/v1/admin/**; the role is checked again here. */
@RestController
@RequestMapping("/api/v1/admin/reviews")
public class AdminReviewController {

    private final ReviewService reviewService;

    public AdminReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    public PageResponse<ReviewResponse> list(@RequestHeader(value = "X-User-Roles", required = false) String roles,
                                             @RequestParam(required = false) ReviewStatus status,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        CallerContext.requireAdmin(roles);
        return reviewService.listForAdmin(status, page, size);
    }

    /** Hide an inappropriate review (HIDDEN) or show it again (VISIBLE). */
    @PatchMapping("/{reviewId}/status")
    public ReviewResponse updateStatus(@RequestHeader(value = "X-User-Roles", required = false) String roles,
                                       @PathVariable Long reviewId,
                                       @Valid @RequestBody ReviewStatusRequest request) {
        CallerContext.requireAdmin(roles);
        return reviewService.updateStatus(reviewId, request.status());
    }
}
