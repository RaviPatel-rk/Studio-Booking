package com.studiobooking.booking.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import com.studiobooking.booking.entity.Booking;
import com.studiobooking.booking.entity.BookingStatus;
import com.studiobooking.booking.entity.CancelledBy;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface BookingRepository extends JpaRepository<Booking, Long>, JpaSpecificationExecutor<Booking> {

    /** Row lock for every status change, so a payment confirmation and the expiry job cannot cross each other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") Long id);

    /** Bookings of one studio whose blocked range overlaps from..to (touching ends do not overlap). */
    @Query("select b from Booking b where b.studioId = :studioId and b.status in :statuses "
            + "and b.startTime < :to and b.blockedUntil > :from order by b.startTime")
    List<Booking> findBlocking(@Param("studioId") Long studioId, @Param("statuses") Collection<BookingStatus> statuses,
                               @Param("from") Instant from, @Param("to") Instant to);

    boolean existsByStudioIdAndStatusInAndStartTimeLessThanAndBlockedUntilGreaterThan(
            Long studioId, Collection<BookingStatus> statuses, Instant to, Instant from);

    /** An owner's bookings that overlap from..to, for the calendar. */
    @Query("select b from Booking b where b.ownerId = :ownerId and b.status in :statuses "
            + "and b.startTime < :to and b.endTime > :from order by b.startTime")
    List<Booking> findForCalendar(@Param("ownerId") Long ownerId, @Param("statuses") Collection<BookingStatus> statuses,
                                  @Param("from") Instant from, @Param("to") Instant to);

    long countByCustomerIdAndStatusIn(Long customerId, Collection<BookingStatus> statuses);

    long countByOwnerIdAndStatus(Long ownerId, BookingStatus status);

    long countByOwnerIdAndStatusAndStartTimeAfter(Long ownerId, BookingStatus status, Instant after);

    @Query("select coalesce(sum(b.totalAmount), 0) from Booking b where b.ownerId = :ownerId and b.status in :statuses")
    BigDecimal sumAmountByOwnerAndStatusIn(@Param("ownerId") Long ownerId,
                                           @Param("statuses") Collection<BookingStatus> statuses);

    /** Unpaid bookings whose hold has run out; read before they are cancelled so their customers can be told. */
    @Query("select b from Booking b where b.status in :unpaid and b.holdExpiresAt < :now")
    List<Booking> findOverdueUnpaid(@Param("unpaid") Collection<BookingStatus> unpaid, @Param("now") Instant now);

    /** Bookings with this status that start between from and to, for the reminder job. */
    @Query("select b from Booking b where b.status = :status and b.startTime > :from and b.startTime <= :to")
    List<Booking> findConfirmedStartingBetween(@Param("status") BookingStatus status, @Param("from") Instant from,
                                               @Param("to") Instant to);

    /**
     * All five dashboard metrics for one owner in a single query.
     * Returns a list with one Object[] row: [0]=upcomingConfirmed, [1]=awaitingPayment,
     * [2]=completed, [3]=cancelled, [4]=earnings (BigDecimal or null).
     * Using List<Object[]> avoids a NullPointerException / ArrayIndexOutOfBoundsException
     * when the owner has no bookings (Hibernate returns an empty list, not null or a bare Object[]).
     */
    @Query("select "
            + "  sum(case when b.status = 'CONFIRMED' and b.startTime > :now then 1 else 0 end), "
            + "  sum(case when b.status = 'HOLD' or b.status = 'PENDING_PAYMENT' then 1 else 0 end), "
            + "  sum(case when b.status = 'COMPLETED' then 1 else 0 end), "
            + "  sum(case when b.status = 'CANCELLED' then 1 else 0 end), "
            + "  sum(case when b.status = 'CONFIRMED' or b.status = 'COMPLETED' then b.totalAmount else 0 end) "
            + "from Booking b where b.ownerId = :ownerId")
    List<Object[]> dashboardStats(@Param("ownerId") Long ownerId, @Param("now") Instant now);

    /** Cancels every unpaid booking whose hold has run out. Returns how many were cancelled. */
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Booking b set b.status = :cancelled, b.cancelledAt = :now, b.cancelledBy = :by, "
            + "b.cancelReason = :reason, b.holdExpiresAt = null, b.updatedAt = :now "
            + "where b.status in :unpaid and b.holdExpiresAt < :now")
    int cancelExpired(@Param("now") Instant now, @Param("cancelled") BookingStatus cancelled,
                      @Param("by") CancelledBy by, @Param("reason") String reason,
                      @Param("unpaid") Collection<BookingStatus> unpaid);
}
