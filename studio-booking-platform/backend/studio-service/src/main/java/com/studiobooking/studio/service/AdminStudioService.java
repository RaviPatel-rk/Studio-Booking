package com.studiobooking.studio.service;

import lombok.extern.slf4j.Slf4j;

import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioResponse;
import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioStatus;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Paging;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Moderation. Approving makes a published studio public. Rejecting hides it again, so it also works as a takedown
 * of a studio that was approved earlier. The owner can publish a rejected studio again to request a new review.
 */
@Slf4j
@Service
public class AdminStudioService {

    private final StudioRepository studioRepository;

    public AdminStudioService(StudioRepository studioRepository) {
        this.studioRepository = studioRepository;
    }

    /** All studios, newest first, optionally only those with the given approval status. */
    @Transactional(readOnly = true)
    public PageResponse<StudioResponse> list(ApprovalStatus approvalStatus, int page, int size) {
        var pageable = Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Studio> result = approvalStatus == null ? studioRepository.findAll(pageable)
                : studioRepository.findByApprovalStatus(approvalStatus, pageable);
        return PageResponse.from(result, StudioResponse::from);
    }

    /** The moderation queue: published studios waiting for a decision, oldest first. */
    @Transactional(readOnly = true)
    public PageResponse<StudioResponse> pending(int page, int size) {
        var pageable = Paging.of(page, size, Sort.by(Sort.Direction.ASC, "createdAt"));
        return PageResponse.from(
                studioRepository.findByApprovalStatusAndStatus(ApprovalStatus.PENDING, StudioStatus.ACTIVE, pageable),
                StudioResponse::from);
    }

    @Transactional(readOnly = true)
    public StudioResponse get(Long studioId) {
        return StudioResponse.from(find(studioId));
    }

    @Transactional
    public StudioResponse approve(Long studioId) {
        log.info("AdminStudioService: approving studioId={}", studioId);
        Studio studio = find(studioId);
        studio.setApprovalStatus(ApprovalStatus.APPROVED);
        log.info("AdminStudioService: studioId={} successfully APPROVED", studioId);
        return StudioResponse.from(studio);
    }

    @Transactional
    public StudioResponse reject(Long studioId) {
        log.info("AdminStudioService: rejecting studioId={}", studioId);
        Studio studio = find(studioId);
        studio.setApprovalStatus(ApprovalStatus.REJECTED);
        log.info("AdminStudioService: studioId={} successfully REJECTED", studioId);
        return StudioResponse.from(studio);
    }

    private Studio find(Long studioId) {
        return studioRepository.findById(studioId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
    }
}
