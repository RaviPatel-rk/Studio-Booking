package com.studiobooking.studio.service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioSummary;
import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.entity.Favorite;
import com.studiobooking.studio.entity.PricingRuleType;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioStatus;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.FavoriteRepository;
import com.studiobooking.studio.repository.PricingRuleRepository;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Paging;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * A customer's saved studios. Adding and removing are idempotent: doing it twice is not an error.
 * A favorite whose studio is no longer published/approved is kept but not listed.
 */
@Service
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final StudioRepository studioRepository;
    private final PricingRuleRepository pricingRuleRepository;

    public FavoriteService(FavoriteRepository favoriteRepository, StudioRepository studioRepository,
                           PricingRuleRepository pricingRuleRepository) {
        this.favoriteRepository = favoriteRepository;
        this.studioRepository = studioRepository;
        this.pricingRuleRepository = pricingRuleRepository;
    }

    @Transactional
    public void add(Long userId, Long studioId) {
        Studio studio = studioRepository.findById(studioId)
                .filter(found -> found.getStatus() == StudioStatus.ACTIVE
                        && found.getApprovalStatus() == ApprovalStatus.APPROVED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
        if (favoriteRepository.findByUserIdAndStudioId(userId, studio.getId()).isPresent()) {
            return;
        }
        try {
            favoriteRepository.saveAndFlush(new Favorite(userId, studio.getId()));
        } catch (DataIntegrityViolationException e) {
            // Added twice at the same moment: the studio is a favorite either way.
        }
    }

    @Transactional
    public void remove(Long userId, Long studioId) {
        favoriteRepository.deleteByUserIdAndStudioId(userId, studioId);
    }

    /** Ids only, so the search page can mark the hearts with one request. */
    @Transactional(readOnly = true)
    public List<Long> ids(Long userId) {
        return favoriteRepository.findByUserId(userId).stream().map(Favorite::getStudioId).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<StudioSummary> list(Long userId, int page, int size) {
        Page<Favorite> favorites = favoriteRepository.findByUserId(userId,
                Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        List<Long> studioIds = favorites.getContent().stream().map(Favorite::getStudioId).toList();

        Map<Long, Studio> studios = studioRepository.findAllById(studioIds).stream()
                .collect(Collectors.toMap(Studio::getId, studio -> studio));
        Map<Long, BigDecimal> prices = new HashMap<>();
        if (!studioIds.isEmpty()) {
            pricingRuleRepository.findByStudioIdInAndRuleType(studioIds, PricingRuleType.DEFAULT)
                    .forEach(rule -> prices.put(rule.getStudioId(), rule.getHourlyPrice()));
        }
        // Keep the "newest favorite first" order; skip studios that are no longer public.
        List<StudioSummary> content = studioIds.stream()
                .map(studios::get)
                .filter(studio -> studio != null && studio.getStatus() == StudioStatus.ACTIVE
                        && studio.getApprovalStatus() == ApprovalStatus.APPROVED)
                .map(studio -> StudioSummary.from(studio, prices.get(studio.getId())))
                .toList();
        return new PageResponse<>(content, favorites.getNumber(), favorites.getSize(),
                favorites.getTotalElements(), favorites.getTotalPages());
    }
}
