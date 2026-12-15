package com.studiobooking.booking.service;

import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.studiobooking.booking.client.UserClient;
import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.OwnerDashboard;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.exception.ApiException;
import com.studiobooking.booking.repository.BookingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The owner's numbers and calendar, built from bookings (PDF 8.6: /owner/dashboard and /owner/calendar). */
@Service
public class OwnerOverviewService {

    private static final int MAX_CALENDAR_DAYS = 62;
    private static final Set<BookingStatus> EARNING = Set.of(BookingStatus.CONFIRMED, BookingStatus.COMPLETED);

    private final BookingRepository bookingRepository;
    private final UserClient userClient;
    private final Clock clock;

    public OwnerOverviewService(BookingRepository bookingRepository, UserClient userClient, Clock clock) {
        this.bookingRepository = bookingRepository;
        this.userClient = userClient;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public OwnerDashboard dashboard(Long ownerId) {
        return new OwnerDashboard(
                bookingRepository.countByOwnerIdAndStatusAndStartTimeAfter(ownerId, BookingStatus.CONFIRMED,
                        clock.instant()),
                bookingRepository.countByOwnerIdAndStatus(ownerId, BookingStatus.HOLD)
                        + bookingRepository.countByOwnerIdAndStatus(ownerId, BookingStatus.PENDING_PAYMENT),
                bookingRepository.countByOwnerIdAndStatus(ownerId, BookingStatus.COMPLETED),
                bookingRepository.countByOwnerIdAndStatus(ownerId, BookingStatus.CANCELLED),
                bookingRepository.sumAmountByOwnerAndStatusIn(ownerId, EARNING));
    }

    /** Live bookings (not cancelled) of the owner's studios that overlap from..to. */
    @Transactional(readOnly = true)
    public List<BookingResponse> calendar(Long ownerId, OffsetDateTime from, OffsetDateTime to) {
        if (!to.isAfter(from) || Duration.between(from, to).toDays() > MAX_CALENDAR_DAYS) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "to must be after from, at most " + MAX_CALENDAR_DAYS + " days apart");
        }
        List<BookingResponse> bookings = bookingRepository
                .findForCalendar(ownerId, BookingStatus.LIVE, from.toInstant(), to.toInstant())
                .stream().map(BookingResponse::from).toList();
        Set<Long> customerIds = new HashSet<>();
        bookings.forEach(b -> customerIds.add(b.customerId()));
        Map<Long, String> names = userClient.names(customerIds);
        return bookings.stream().map(b -> b.withNames(names)).toList();
    }
}
