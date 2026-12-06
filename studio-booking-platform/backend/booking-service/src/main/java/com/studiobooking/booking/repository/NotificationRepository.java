package com.studiobooking.booking.repository;

import java.time.Instant;

import com.studiobooking.booking.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByRecipientUserIdOrderByCreatedAtDesc(Long recipientUserId, Pageable pageable);

    long countByRecipientUserIdAndReadFalse(Long recipientUserId);

    /** Marks every unread notification of this recipient read in one statement, for "mark all read". */
    @Modifying
    @Query("update Notification n set n.read = true, n.readAt = :now "
            + "where n.recipientUserId = :recipientUserId and n.read = false")
    int markAllRead(@Param("recipientUserId") Long recipientUserId, @Param("now") Instant now);
}
