package com.studiobooking.auth.repository;

import java.util.Optional;

import com.studiobooking.auth.entity.OtpCode;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Long> {

    Optional<OtpCode> findFirstByTargetAndConsumedFalseOrderByCreatedAtDesc(String target);
}
