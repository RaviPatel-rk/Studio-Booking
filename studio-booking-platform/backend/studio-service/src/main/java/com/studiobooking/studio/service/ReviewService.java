package com.studiobooking.studio.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import lombok.extern.slf4j.Slf4j;

import com.studiobooking.studio.client.BookingClient;
import com.studiobooking.studio.client.BookingInfo;
import com.studiobooking.studio.client.UserClient;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.ReviewRequest;
import com.studiobooking.studio.dto.ReviewResponse;
import com.studiobooking.studio.entity.Review;
import com.studiobooking.studio.entity.ReviewStatus;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.ReviewRepository;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Paging;
import com.studiobooking.studio.util.Text;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reviews of studios. A customer can review a studio once per booking, and only after that booking is COMPLETED.
 * The average rating and review count on the studio are recalculated whenever a review is added or hidden/shown,
 * so the search can sort by rating with a plain column.
 */
@Slf4j
@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final StudioRepository studioRepository;
    private final PublicStudioService publicStudioService;
    private final BookingClient bookingClient;
    private final UserClient userClient;

    public ReviewService(ReviewRepository reviewRepository, StudioRepository studioRepository,
                         PublicStudioService publicStudioService, BookingClient bookingClient,
                         UserClient userClient) {
        this.reviewRepository = reviewRepository;
        this.studioRepository = studioRepository;
        this.publicStudioService = publicStudioService;
        this.bookingClient = bookingClient;
        this.userClient = userClient;
    }

    /** Visible reviews of a published studio, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> listForStudio(String idOrSlug, int page, int size) {
        Studio studio = publicStudioService.findVisible(idOrSlug);
        Page<Review> reviews = reviewRepository.findByStudioIdAndStatus(studio.getId(), ReviewStatus.VISIBLE,
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        Map<Long, String> names = userClient.names(reviews.getContent().stream().map(Review::getCustomerId).toList());
        return PageResponse.from(reviews, r -> ReviewResponse.from(r, studio.getName(), names.get(r.getCustomerId())));
    }

    @Transactional
    public ReviewResponse create(Long customerId, String idOrSlug, ReviewRequest request) {
        log.info("ReviewService: create initiated - customerId={}, studio={}, bookingId={}",
                customerId, idOrSlug, request.bookingId());
        Studio studio = publicStudioService.findVisible(idOrSlug);

        BookingInfo booking = bookingClient.getBooking(request.bookingId());
        // Someone else's booking is reported as "not found", like everywhere else in the platform.
        if (!customerId.equals(booking.customerId()) || !studio.getId().equals(booking.studioId())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Booking not found");
        }
        if (!"COMPLETED".equals(booking.status())) {
            throw new ApiException(HttpStatus.CONFLICT, "You can review a studio after the booking is completed");
        }
        if (reviewRepository.existsByBookingId(booking.id())) {
            throw new ApiException(HttpStatus.CONFLICT, "This booking already has a review");
        }

        Review review;
        try {
            review = reviewRepository.saveAndFlush(new Review(studio.getId(), booking.id(), customerId,
                    request.rating(), Text.trimToNull(request.comment())));
        } catch (DataIntegrityViolationException e) {
            // Two requests at the same time: the UNIQUE booking_id decides.
            throw new ApiException(HttpStatus.CONFLICT, "This booking already has a review");
        }
        recalculate(studio);
        log.info("ReviewService: review created - reviewId={}, studioId={}", review.getId(), studio.getId());
        return ReviewResponse.from(review, studio.getName(), userClient.names(List.of(customerId)).get(customerId));
    }

    // ---- admin moderation ----

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> listForAdmin(ReviewStatus status, int page, int size) {
        Sort newest = Sort.by(Sort.Direction.DESC, "createdAt");
        Page<Review> reviews = status == null
                ? reviewRepository.findAll(Paging.of(page, size, newest))
                : reviewRepository.findByStatus(status, Paging.of(page, size, newest));

        Set<Long> studioIds = reviews.getContent().stream().map(Review::getStudioId).collect(Collectors.toSet());
        Map<Long, String> studioNames = studioRepository.findAllById(studioIds).stream()
                .collect(Collectors.toMap(Studio::getId, Studio::getName));
        Map<Long, String> userNames = userClient.names(new HashSet<>(
                reviews.getContent().stream().map(Review::getCustomerId).toList()));
        return PageResponse.from(reviews, r -> ReviewResponse.from(r, studioNames.get(r.getStudioId()),
                userNames.get(r.getCustomerId())));
    }

    @Transactional
    public ReviewResponse updateStatus(Long reviewId, ReviewStatus status) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Review not found"));
        Studio studio = studioRepository.findById(review.getStudioId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
        review.setStatus(status);
        reviewRepository.saveAndFlush(review);
        recalculate(studio);
        log.info("ReviewService: review {} set to {}", reviewId, status);
        return ReviewResponse.from(review, studio.getName(),
                userClient.names(List.of(review.getCustomerId())).get(review.getCustomerId()));
    }

    /** Average of the visible reviews, rounded to 2 decimals; 0 when there are none. */
    private void recalculate(Studio studio) {
        long count = reviewRepository.countByStudioIdAndStatus(studio.getId(), ReviewStatus.VISIBLE);
        Double average = reviewRepository.averageRating(studio.getId(), ReviewStatus.VISIBLE);
        studio.setReviewCount((int) count);
        studio.setAvgRating(average == null ? BigDecimal.ZERO
                : BigDecimal.valueOf(average).setScale(2, RoundingMode.HALF_UP));
        studioRepository.save(studio);
    }
}
