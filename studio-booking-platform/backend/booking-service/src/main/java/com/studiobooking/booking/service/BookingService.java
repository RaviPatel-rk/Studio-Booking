package com.studiobooking.booking.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.studiobooking.booking.client.StudioClient;
import com.studiobooking.booking.client.UserClient;
import com.studiobooking.booking.dto.BookingResponse;
import com.studiobooking.booking.dto.BusyRange;
import com.studiobooking.booking.dto.CancellationPreview;
import com.studiobooking.booking.dto.CreateHoldRequest;
import com.studiobooking.booking.dto.CreateMultiHoldRequest;
import com.studiobooking.booking.dto.InvoiceResponse;
import com.studiobooking.booking.dto.PageResponse;
import com.studiobooking.booking.dto.StudioQuote;
import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.entity.CancelledBy;
import com.studiobooking.booking.exception.ApiException;
import com.studiobooking.booking.repository.BookingRepository;
import com.studiobooking.booking.repository.BookingSpecs;
import com.studiobooking.booking.util.Paging;
import lombok.extern.slf4j.Slf4j;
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
@Slf4j
@Service
public class BookingService {

    private static final Set<BookingStatus> UNPAID = Set.of(BookingStatus.HOLD, BookingStatus.PENDING_PAYMENT);

    private final BookingRepository bookingRepository;
    private final StudioClient studioClient;
    private final UserClient userClient;
    private final NotificationService notifications;
    private final Clock clock;
    private final int holdMinutes;
    private final int paymentWindowMinutes;
    private final int maxOpenHolds;
    private final boolean testPaymentEnabled;

    public BookingService(BookingRepository bookingRepository, StudioClient studioClient, UserClient userClient,
                          NotificationService notifications, Clock clock,
                          @Value("${app.booking.hold-minutes:10}") int holdMinutes,
                          @Value("${app.booking.payment-window-minutes:15}") int paymentWindowMinutes,
                          @Value("${app.booking.max-open-holds:3}") int maxOpenHolds,
                          @Value("${app.booking.test-payment-enabled:false}") boolean testPaymentEnabled) {
        this.bookingRepository = bookingRepository;
        this.studioClient = studioClient;
        this.userClient = userClient;
        this.notifications = notifications;
        this.clock = clock;
        this.holdMinutes = holdMinutes;
        this.paymentWindowMinutes = paymentWindowMinutes;
        this.maxOpenHolds = maxOpenHolds;
        this.testPaymentEnabled = testPaymentEnabled;
    }

    // ---- customer ----

    @Transactional
    public BookingResponse createHold(Long customerId, CreateHoldRequest request) {
        log.info("BookingService: createHold initiated - customerId={}, studioId={}, startTime={}, endTime={}",
                customerId, request.studioId(), request.startTime(), request.endTime());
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
        checkOpenHolds(customerId, 1);
        return holdSlot(customerId, request.studioId(), start, end, now);
    }

    /**
     * Holds several slots of one studio at once. It runs in one transaction, so if any slot is taken or invalid
     * nothing is held. The open-hold limit counts all the new slots.
     */
    @Transactional
    public List<BookingResponse> createHolds(Long customerId, CreateMultiHoldRequest request) {
        log.info("BookingService: createHolds initiated - customerId={}, studioId={}, slots={}",
                customerId, request.studioId(), request.slots().size());
        Instant now = clock.instant();
        for (CreateMultiHoldRequest.Slot slot : request.slots()) {
            if (!slot.endTime().toInstant().isAfter(slot.startTime().toInstant())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "endTime must be after startTime");
            }
            if (!slot.startTime().toInstant().isAfter(now)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "startTime must be in the future");
            }
        }
        expireOverdue(now);
        checkOpenHolds(customerId, request.slots().size());
        return request.slots().stream()
                .map(slot -> holdSlot(customerId, request.studioId(), slot.startTime().toInstant(),
                        slot.endTime().toInstant(), now))
                .toList();
    }

    private void checkOpenHolds(Long customerId, int adding) {
        long open = bookingRepository.countByCustomerIdAndStatusIn(customerId, UNPAID);
        if (open + adding > maxOpenHolds) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "You can have at most " + maxOpenHolds + " bookings waiting for payment (you have " + open
                            + "). Pay or cancel one first.");
        }
    }

    private BookingResponse holdSlot(Long customerId, Long studioId, Instant start, Instant end, Instant now) {
        StudioQuote quote = studioClient.quote(studioId, start, end);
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
            Booking saved = bookingRepository.saveAndFlush(booking);
            log.info("BookingService: hold created successfully - bookingId={}, studioId={}, customerId={}, start={}, end={}",
                    saved.getId(), saved.getStudioId(), saved.getCustomerId(), saved.getStartTime(), saved.getEndTime());
            return BookingResponse.from(saved);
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
        log.info("BookingService: cancel request received - bookingId={}, userId={}, isAdmin={}, reason='{}'",
                id, userId, admin, reason);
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
        boolean wasCancelled = booking.getStatus() == BookingStatus.CANCELLED;
        booking.cancel(by, trimToNull(reason), clock.instant());
        if (!wasCancelled) {
            notifyCancelled(booking, by);
        }
        log.info("BookingService: booking cancelled successfully - bookingId={}, cancelledBy={}", id, by);
        return BookingResponse.from(booking);
    }

    /**
     * What a cancellation now would refund, for the cancel dialog. The caller must be allowed to see the booking.
     * Nothing is refunded automatically until payment-service exists.
     */
    @Transactional(readOnly = true)
    public CancellationPreview cancellationPreview(Long id, Long userId, boolean admin) {
        Booking booking = find(id);
        boolean byCustomer = userId.equals(booking.getCustomerId());
        if (!admin && !byCustomer && !userId.equals(booking.getOwnerId())) {
            throw notFound();
        }
        long hours = Duration.between(clock.instant(), booking.getStartTime()).toHours();
        int percent;
        if (!byCustomer || admin) {
            percent = 100; // the owner or an admin cancels: the customer gets everything back
        } else if (hours > 48) {
            percent = 100;
        } else if (hours >= 24) {
            percent = 50;
        } else {
            percent = 0;
        }
        // Only a confirmed or completed booking has been paid for.
        boolean paid = booking.getStatus() == BookingStatus.CONFIRMED || booking.getStatus() == BookingStatus.COMPLETED;
        BigDecimal amount = paid
                ? booking.getTotalAmount().multiply(BigDecimal.valueOf(percent)).divide(BigDecimal.valueOf(100), 2,
                        RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2);
        return new CancellationPreview(hours, percent, amount, booking.getCurrency(),
                "More than 48 hours before the start: 100%. 24 to 48 hours: 50%. Under 24 hours: 0%. "
                        + "If the owner cancels: 100%.");
    }

    /** A receipt for a confirmed or completed booking. The customer, the studio's owner and an admin may read it. */
    @Transactional(readOnly = true)
    public InvoiceResponse invoice(Long id, Long userId, boolean admin) {
        Booking booking = find(id);
        if (!admin && !userId.equals(booking.getCustomerId()) && !userId.equals(booking.getOwnerId())) {
            throw notFound();
        }
        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException(HttpStatus.CONFLICT, "An invoice exists only for a confirmed or completed booking");
        }
        BookingResponse response = BookingResponse.from(booking);
        Map<Long, String> names = userClient.names(new HashSet<>(List.of(booking.getCustomerId(), booking.getOwnerId())));
        Instant issued = booking.getConfirmedAt() != null ? booking.getConfirmedAt() : booking.getCreatedAt();
        return new InvoiceResponse(String.format("INV-%06d", booking.getId()),
                issued.atZone(ZoneId.of(booking.getTimezone())).toOffsetDateTime(), booking.getId(),
                booking.getStudioName(), names.get(booking.getCustomerId()), names.get(booking.getOwnerId()),
                response.startTime(), response.endTime(),
                Duration.between(booking.getStartTime(), booking.getEndTime()).toMinutes(), booking.getTimezone(),
                booking.getTotalAmount(), booking.getCurrency(), booking.getStatus());
    }

    /**
     * TESTING ONLY, until payment-service exists: the customer "pays" without paying and the booking is confirmed.
     * Off unless {@code app.booking.test-payment-enabled=true}; when off it answers 404 as if it did not exist.
     * Remove it when payment-service calls {@link #confirm(Long)} after a real payment.
     */
    @Transactional
    public BookingResponse confirmWithoutPayment(Long id, Long customerId) {
        log.info("BookingService: confirmWithoutPayment initiated - bookingId={}, customerId={}", id, customerId);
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
        boolean wasConfirmed = booking.getStatus() == BookingStatus.CONFIRMED;
        booking.confirm(now);
        if (!wasConfirmed) {
            notifyConfirmed(booking);
        }
        log.info("BookingService: confirmed booking without payment successfully - bookingId={}", id);
        return BookingResponse.from(booking);
    }

    // ---- owner ----

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> listForOwner(Long ownerId, BookingStatus status, Long studioId,
                                                      OffsetDateTime from, OffsetDateTime to, int page, int size) {
        return withNames(PageResponse.from(bookingRepository.findAll(
                BookingSpecs.forOwner(ownerId, status, studioId,
                        from == null ? null : from.toInstant(), to == null ? null : to.toInstant()),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "startTime"))), BookingResponse::from));
    }

    @Transactional
    public BookingResponse complete(Long id, Long ownerId) {
        Booking booking = lock(id);
        if (!ownerId.equals(booking.getOwnerId())) {
            throw notFound();
        }
        boolean wasCompleted = booking.getStatus() == BookingStatus.COMPLETED;
        booking.complete(clock.instant());
        if (!wasCompleted) {
            notifications.send(booking.getCustomerId(), "BOOKING_COMPLETED", "How was your session?",
                    "Your booking at " + booking.getStudioName() + " is completed. You can now leave a review.",
                    booking.getId());
        }
        return BookingResponse.from(booking);
    }

    // ---- admin ----

    @Transactional(readOnly = true)
    public PageResponse<BookingResponse> listForAdmin(BookingStatus status, Long studioId, Long customerId,
                                                      int page, int size) {
        return withNames(PageResponse.from(bookingRepository.findAll(BookingSpecs.forAdmin(status, studioId, customerId),
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))), BookingResponse::from));
    }

    // ---- used by payment-service (internal endpoints) ----

    /** Payment has started: give the customer the longer payment window. Repeated calls change nothing. */
    @Transactional
    public BookingResponse paymentStarted(Long id) {
        log.info("BookingService: paymentStarted initiated - bookingId={}", id);
        Booking booking = lock(id);
        booking.markPendingPayment(clock.instant().plusSeconds(paymentWindowMinutes * 60L));
        log.info("BookingService: bookingId={} marked as PENDING_PAYMENT", id);
        return BookingResponse.from(booking);
    }

    /** Payment succeeded. Repeated calls (webhook retries) change nothing. 409 when the booking was cancelled. */
    @Transactional
    public BookingResponse confirm(Long id) {
        log.info("BookingService: confirm initiated - bookingId={}", id);
        Booking booking = lock(id);
        boolean wasConfirmed = booking.getStatus() == BookingStatus.CONFIRMED;
        booking.confirm(clock.instant());
        if (!wasConfirmed) {
            notifyConfirmed(booking);
        }
        log.info("BookingService: bookingId={} confirmed successfully with payment", id);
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
        // Read who is affected first: the bulk update below does not load the bookings.
        List<Booking> overdue = bookingRepository.findOverdueUnpaid(UNPAID, now);
        int count = bookingRepository.cancelExpired(now, BookingStatus.CANCELLED, CancelledBy.SYSTEM,
                "Payment not completed in time", UNPAID);
        for (Booking booking : overdue) {
            notifications.send(booking.getCustomerId(), "BOOKING_EXPIRED", "Booking released",
                    "Your hold for " + booking.getStudioName() + " ran out because payment was not completed in time.",
                    booking.getId());
        }
        if (count > 0) {
            log.info("Cancelled {} expired booking hold(s)", count);
        }
        return count;
    }

    /** Reminder for bookings that start within the next {@code hoursAhead} hours. Sent once per person. */
    @Transactional
    public int sendReminders(Instant now, int hoursAhead) {
        int sent = 0;
        for (Booking booking : bookingRepository.findConfirmedStartingBetween(BookingStatus.CONFIRMED, now,
                now.plus(Duration.ofHours(hoursAhead)))) {
            String when = booking.getStartTime().atZone(ZoneId.of(booking.getTimezone()))
                    .format(DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm"));
            for (Long userId : new HashSet<>(List.of(booking.getCustomerId(), booking.getOwnerId()))) {
                if (!notifications.alreadySent(userId, booking.getId(), "BOOKING_REMINDER")) {
                    notifications.send(userId, "BOOKING_REMINDER", "Booking reminder",
                            booking.getStudioName() + " is booked on " + when + " (" + booking.getTimezone() + ").",
                            booking.getId());
                    sent++;
                }
            }
        }
        return sent;
    }

    // ---- helpers ----

    private PageResponse<BookingResponse> withNames(PageResponse<BookingResponse> page) {
        Set<Long> ids = new HashSet<>();
        page.content().forEach(b -> {
            ids.add(b.customerId());
            ids.add(b.ownerId());
        });
        Map<Long, String> names = userClient.names(ids);
        return new PageResponse<>(page.content().stream().map(b -> b.withNames(names)).toList(), page.page(),
                page.size(), page.totalElements(), page.totalPages());
    }

    private void notifyConfirmed(Booking booking) {
        notifications.send(booking.getCustomerId(), "BOOKING_CONFIRMED", "Booking confirmed",
                "Your booking at " + booking.getStudioName() + " is confirmed.", booking.getId());
        notifications.send(booking.getOwnerId(), "NEW_BOOKING", "New booking",
                "A new booking was confirmed for " + booking.getStudioName() + ".", booking.getId());
    }

    /** Tells the other side. The one who cancelled already knows. */
    private void notifyCancelled(Booking booking, CancelledBy by) {
        String text = "The booking at " + booking.getStudioName() + " was cancelled.";
        if (by != CancelledBy.CUSTOMER) {
            notifications.send(booking.getCustomerId(), "BOOKING_CANCELLED", "Booking cancelled", text,
                    booking.getId());
        }
        if (by != CancelledBy.OWNER) {
            notifications.send(booking.getOwnerId(), "BOOKING_CANCELLED", "Booking cancelled", text, booking.getId());
        }
    }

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
