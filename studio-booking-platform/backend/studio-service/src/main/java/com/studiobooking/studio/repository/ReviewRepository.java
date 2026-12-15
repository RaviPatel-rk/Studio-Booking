package com.studiobooking.studio.repository;

import com.studiobooking.studio.entity.Review;
import com.studiobooking.studio.entity.ReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    boolean existsByBookingId(Long bookingId);

    Page<Review> findByStudioIdAndStatus(Long studioId, ReviewStatus status, Pageable pageable);

    Page<Review> findByStatus(ReviewStatus status, Pageable pageable);

    long countByStudioIdAndStatus(Long studioId, ReviewStatus status);

    /** Average rating of the reviews with this status, null when there are none. */
    @Query("select avg(r.rating) from Review r where r.studioId = :studioId and r.status = :status")
    Double averageRating(@Param("studioId") Long studioId, @Param("status") ReviewStatus status);
}
