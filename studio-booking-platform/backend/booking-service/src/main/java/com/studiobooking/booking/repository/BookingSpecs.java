package com.studiobooking.booking.repository;

import java.time.Instant;

import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.BookingStatus;
import org.springframework.data.jpa.domain.Specification;

/** Optional filters for the booking lists. A null filter is left out. */
public final class BookingSpecs {

    private BookingSpecs() {
    }

    public static Specification<Booking> forCustomer(Long customerId, BookingStatus status) {
        Specification<Booking> spec = (root, query, cb) -> cb.equal(root.get("customerId"), customerId);
        return status == null ? spec : spec.and(status(status));
    }

    /** from and to filter on the start time of the booking: from (inclusive) up to to (exclusive). */
    public static Specification<Booking> forOwner(Long ownerId, BookingStatus status, Long studioId,
                                                  Instant from, Instant to) {
        Specification<Booking> spec = (root, query, cb) -> cb.equal(root.get("ownerId"), ownerId);
        if (status != null) {
            spec = spec.and(status(status));
        }
        if (studioId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("studioId"), studioId));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.<Instant>get("startTime"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThan(root.<Instant>get("startTime"), to));
        }
        return spec;
    }

    public static Specification<Booking> forAdmin(BookingStatus status, Long studioId, Long customerId) {
        Specification<Booking> spec = (root, query, cb) -> cb.conjunction();
        if (status != null) {
            spec = spec.and(status(status));
        }
        if (studioId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("studioId"), studioId));
        }
        if (customerId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("customerId"), customerId));
        }
        return spec;
    }

    private static Specification<Booking> status(BookingStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }
}
