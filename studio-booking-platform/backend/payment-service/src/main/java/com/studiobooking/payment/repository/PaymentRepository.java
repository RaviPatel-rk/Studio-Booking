package com.studiobooking.payment.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.studiobooking.payment.entity.Payment;
import com.studiobooking.payment.entity.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    Optional<Payment> findByBookingId(Long bookingId);

    Optional<Payment> findByRazorpayOrderId(String orderId);

    Page<Payment> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<Payment> findByStatusOrderByCreatedAtDesc(PaymentStatus status, Pageable pageable);

    Page<Payment> findByOwnerIdOrderByCreatedAtDesc(Long ownerId, Pageable pageable);

    Page<Payment> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);

    /** Sum of captured amounts for one owner, for the earnings overview. */
    @Query("SELECT COALESCE(SUM(p.ownerPayout), 0) FROM Payment p WHERE p.ownerId = :ownerId AND p.status = 'CAPTURED'")
    java.math.BigDecimal sumOwnerPayout(@Param("ownerId") Long ownerId);

    /** Sum of captured amounts for one owner for a date range. */
    @Query("SELECT COALESCE(SUM(p.ownerPayout), 0) FROM Payment p WHERE p.ownerId = :ownerId AND p.status = 'CAPTURED' AND p.createdAt BETWEEN :from AND :to")
    java.math.BigDecimal sumOwnerPayoutBetween(@Param("ownerId") Long ownerId,
                                               @Param("from") Instant from,
                                               @Param("to") Instant to);

    /** Payments pending payout (captured but not yet disbursed). */
    List<Payment> findByOwnerIdAndStatusAndPayoutAtIsNull(Long ownerId, PaymentStatus status);

    /** Platform commission totals for admin reports. */
    @Query("SELECT COALESCE(SUM(p.commissionAmount), 0) FROM Payment p WHERE p.status = 'CAPTURED' AND p.createdAt BETWEEN :from AND :to")
    java.math.BigDecimal sumCommissionBetween(@Param("from") Instant from, @Param("to") Instant to);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = 'CAPTURED' AND p.createdAt BETWEEN :from AND :to")
    java.math.BigDecimal sumRevenueBetween(@Param("from") Instant from, @Param("to") Instant to);
}
