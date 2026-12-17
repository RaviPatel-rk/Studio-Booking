package com.studiobooking.studio.repository;

import java.util.Optional;

import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface StudioRepository extends JpaRepository<Studio, Long>, JpaSpecificationExecutor<Studio> {

    Optional<Studio> findBySlug(String slug);

    Page<Studio> findByOwnerId(Long ownerId, Pageable pageable);

    /** Cheap count — used by the owner dashboard to avoid loading full studio objects with image blobs. */
    long countByOwnerId(Long ownerId);

    Page<Studio> findByApprovalStatus(ApprovalStatus approvalStatus, Pageable pageable);

    /** Moderation queue: studios the owner has published (ACTIVE) that still wait for a decision. */
    Page<Studio> findByApprovalStatusAndStatus(ApprovalStatus approvalStatus, StudioStatus status, Pageable pageable);
}
