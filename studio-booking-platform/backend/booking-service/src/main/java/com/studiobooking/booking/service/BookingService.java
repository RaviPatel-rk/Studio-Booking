package com.studiobooking.booking.service;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;

import com.studiobooking.booking.client.StudioClient;
import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.BusyRange;
import com.studiobooking.booking.dto.CreateHoldRequest;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.dto.StudioQuote;
import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.entity.CancelledBy;
import com.studiobooking.booking.exception.ApiException;
import com.studiobooking.booking.repository.BookingRepository;
import com.studiobooking.booking.repository.BookingSpecs;
import com.studiobooking.booking.util.Paging;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates and moves bookings. Rules:
 * <ul>
 * <li>A booking starts as a HOLD for {@code app.booking.hold-minutes}. Nobody else can book the same time (plus the
 * studio's buffer) while it lasts.</li>
 * <li>studio-service decides whether the period is a valid slot and what it costs; this service never prices.</li>
 * <li>Every status change locks the booking row first, so a payment confirmation and the expiry job cannot cross.</li>
 * <li>Confirming works until the expiry job has cancelled the booking. A payment that arrives after that gets a 409
 * and payment-service must refund it.</li>
 * </ul>
 */
@Service
public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);
    private static final Set<BookingStatus> UNPAID = Set.of(BookingStatus.HOLD, BookingStatus.PENDING_PAYMENT);

    private final BookingRepository bookingRepository;
    private final StudioClient studioClient;
    private final NotificationService notificationService;
    private final Clock clock;
    private final int holdMinutes;
    private final int paymentWindowMinutes;
    private final int maxOpenHolds;
    private final boolean testPaymentEnabled;

    public BookingService(BookingRepository bookingRepository, StudioClient studioClient,
                          NotificationService notificationService, Clock clock,
                          @Value("${app.booking.hold-minutes:10}") int holdMinutes,
                          @Value("${app.booking.payment-window-minutes:15}") int paymentWindowMinutes,
                          @Value("${app.booking.max-open-holds:3}") int maxOpenHolds,
                          @Value("${app.booking.test-payment-enabled:false}") boolean testPaymentEnabled) {
        this.bookingRepository = bookingRepository;
        this.studioClient = studioClient;
        this.notificationService = notificationService;
        this.clock = clock;
        this.holdMinutes = holdMinutes;
        this.paymentWindowMinutes = paymentWindowMinutes;
        this.maxOpenHolds = maxOpenHolds;
        this.testPaymentEnabled = testPaymentEnabled;
    }

    // ---- customer ----

    @Transactional
    public BookingResponse createHold(Long customerId, CreateHoldRequest request) {
        Instant now = clock.instant();
        Instant start = request.startTime().toInstant();
        Instant end = request.endTime().toInstant();
        if (!end.isAfter(start)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "endTime must be after startTime");
        }
        if (!start.isAfter(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "startTime must be in the future");
        }

        // Holds that ran out but were not yet swept must not block this request.
        expireOverdue(now);

        if (bookingRepository.countByCustomerIdAndStatusIn(customerId, UNPAID) >= maxOpenHolds) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "You already have " + maxOpenHolds + " bookings waiting for payment. Pay or cancel one first.");
        }

        StudioQuote quote = studioClient.quote(request.studioId(), start, end);
        if (quote.ownerId().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot book your own studio");
        }

        Instant blockedUntil = end.plusSeconds(quote.bufferMinutes() * 60L);
        if (bookingRepository.existsByStudioIdAndStatusInAndStartTimeLessThanAndBlockedUntilGreaterThan(
                quote.studioId(), BookingStatus.BLOCKING, blockedUntil, start)) {
            throw taken();
        }

        Booking booking = Booking.hold(quote.studioId(), quote.studioName(), quote.ownerId(), customerId, start, end,
                blockedUntil, quote.timezone(), quote.price(), quote.currency(),
                now.plusSeconds(holdMinutes * 60L));
        try {
            return BookingResponse.from(bookingRepository.saveAndFlush(booking));
        } catch (DataIntegrityViolationException e) {
            // Two requests raced past the check above; the database constraint let only one through.
            throw taken();
        }
    }

    /** The customer, the studio's owner and an admin can read a booking; anyone else gets "not found". */
    @Transactional(readOnly = true)
    public BookingResponse get(Long id, Long userId, boolean admin) {
        Booking booking = find(id);
        if (!admin && !userId.equals(booking.getCustomerId()) && !userId.equals(booking.getOwnerId())) {
            throw notFound();
        }
        return BookingResponse.from(booking);
    }

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> listForCustomer(Long customerId, BookingStatus status, int page, int size) {
        return PageResponse.from(bookingRepository.findAll(BookingSpecs.forCustomer(customerId, status),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), BookingResponse::from);
    }

    /** Customer, studio owner or admin may cancel. The customer and owner see "not found" for others' bookings. */
    @Transactional
    public BookingResponse cancel(Long id, Long userId, boolean admin, String reason) {
        Booking booking = lock(id);
        CancelledBy by;
        if (admin) {
            by = CancelledBy.ADMIN;
        } else if (userId.equals(booking.getCustomerId())) {
            by = CancelledBy.CUSTOMER;
        } else if (userId.equals(booking.getOwnerId())) {
            by = CancelledBy.OWNER;
        } else {
            throw notFound();
        }
        // The owner is only told when a *confirmed* booking they were alerted about is cancelled by someone else;
        // a hold lapsing, or the owner cancelling their own booking, is not news to them. `before` is read before
        // the state change, and cancel() is a no-op once already cancelled, so no duplicate alert on a retry.
        BookingStatus before = booking.getStatus();
        booking.cancel(by, trimToNull(reason), clock.instant());
        if (before == BookingStatus.CONFIRMED && by != CancelledBy.OWNER) {
            notificationService.bookingCancelled(booking, by);
        }
        return BookingResponse.from(booking);
    }

    /**
     * TESTING ONLY, until payment-service exists: the customer "pays" without paying and the booking is confirmed.
     * Off unless {@code app.booking.test-payment-enabled=true}; when off it answers 404 as if it did not exist.
     * Remove it when payment-service calls {@link #confirm(Long)} after a real payment.
     */
    @Transactional
    public BookingResponse confirmWithoutPayment(Long id, Long customerId) {
        if (!testPaymentEnabled) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Not found");
        }
        Booking booking = lock(id);
        if (!customerId.equals(booking.getCustomerId())) {
            throw notFound();
        }
        Instant now = clock.instant();
        if (booking.getStatus().isUnpaid() && booking.getHoldExpiresAt() != null
                && booking.getHoldExpiresAt().isBefore(now)) {
            throw new ApiException(HttpStatus.CONFLICT, "The hold has expired. Please pick the slot again.");
        }
        boolean wasUnconfirmed = booking.getStatus() != BookingStatus.CONFIRMED;
        booking.confirm(now);
        if (wasUnconfirmed) {
            notificationService.bookingConfirmed(booking);
        }
        return BookingResponse.from(booking);
    }

    // ---- owner ----

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> listForOwner(Long ownerId, BookingStatus status, Long studioId,
                                                      OffsetDateTime from, OffsetDateTime to, int page, int size) {
        return PageResponse.from(bookingRepository.findAll(
                BookingSpecs.forOwner(ownerId, status, studioId,
                        from == null ? null : from.toInstant(), to == null ? null : to.toInstant()),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "startTime"))), BookingResponse::from);
    }

    @Transactional
    public BookingResponse complete(Long id, Long ownerId) {
        Booking booking = lock(id);
        if (!ownerId.equals(booking.getOwnerId())) {
            throw notFound();
        }
        booking.complete(clock.instant());
        return BookingResponse.from(booking);
    }

    // ---- admin ----

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> listForAdmin(BookingStatus status, Long studioId, Long customerId,
                                                      int page, int size) {
        return PageResponse.from(bookingRepository.findAll(BookingSpecs.forAdmin(status, studioId, customerId),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), BookingResponse::from);
    }

    // ---- used by payment-service (internal endpoints) ----

    /** Payment has started: give the customer the longer payment window. Repeated calls change nothing. */
    @Transactional
    public BookingResponse paymentStarted(Long id) {
        Booking booking = lock(id);
        booking.markPendingPayment(clock.instant().plusSeconds(paymentWindowMinutes * 60L));
        return BookingResponse.from(booking);
    }

    /** Payment succeeded. Repeated calls (webhook retries) change nothing. 409 when the booking was cancelled. */
    @Transactional
    public BookingResponse confirm(Long id) {
        Booking booking = lock(id);
        // Only alert the owner on the real transition, not on every webhook retry (confirm is idempotent).
        boolean wasUnconfirmed = booking.getStatus() != BookingStatus.CONFIRMED;
        booking.confirm(clock.instant());
        if (wasUnconfirmed) {
            notificationService.bookingConfirmed(booking);
        }
        return BookingResponse.from(booking);
    }

    @Transactional(readOnly = true)
    public BookingResponse getInternal(Long id) {
        return BookingResponse.from(find(id));
    }

    // ---- availability and housekeeping ----

    /** Periods that studio-service must treat as taken. Holds that already ran out are left out. */
    @Transactional(readOnly = true)
    public List<BusyRange> busyRanges(Long studioId, Instant from, Instant to) {
        Instant now = clock.instant();
        return bookingRepository.findBlocking(studioId, BookingStatus.BLOCKING, from, to).stream()
                .filter(b -> !(b.getStatus().isUnpaid() && b.getHoldExpiresAt() != null
                        && b.getHoldExpiresAt().isBefore(now)))
                .map(b -> new BusyRange(b.getStartTime(), b.getBlockedUntil()))
                .toList();
    }

    /** Cancels unpaid bookings whose hold has run out. Called by the scheduler and before each new hold. */
    @Transactional
    public int expireOverdue(Instant now) {
        int count = bookingRepository.cancelExpired(now, BookingStatus.CANCELLED, CancelledBy.SYSTEM,
                "Payment not completed in time", UNPAID);
        if (count > 0) {
            log.info("Cancelled {} expired booking hold(s)", count);
        }
        return count;
    }

    // ---- helpers ----

    private Booking find(Long id) {
        return bookingRepository.findById(id).orElseThrow(BookingService::notFound);
    }

    private Booking lock(Long id) {
        return bookingRepository.findByIdForUpdate(id).orElseThrow(BookingService::notFound);
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "Booking not found");
    }

    private static ApiException taken() {
        return new ApiException(HttpStatus.CONFLICT, "That time was just booked by someone else");
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
