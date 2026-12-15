package com.studiobooking.studio.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.studiobooking.studio.dto.EquipmentDto;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.PricingResponse;
import com.studiobooking.studio.dto.StudioDetail;
import com.studiobooking.studio.dto.StudioSummary;
import com.studiobooking.studio.entity.Amenity;
import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.PricingRule;
import com.studiobooking.studio.entity.PricingRuleType;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioImage;
import com.studiobooking.studio.entity.StudioStatus;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.PricingRuleRepository;
import com.studiobooking.studio.repository.StudioEquipmentRepository;
import com.studiobooking.studio.repository.StudioImageRepository;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Paging;
import com.studiobooking.studio.util.Text;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * What guests and customers see. Only studios the owner has published (ACTIVE) and an admin has approved are
 * visible; anything else is reported as "not found".
 *
 * Sorting: newest, name, rating (best rated first). Not available: sorting by price and the availability filter.
 */
@Service
public class PublicStudioService {

    private final StudioRepository studioRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final StudioImageRepository studioImageRepository;
    private final StudioEquipmentRepository equipmentRepository;

    public PublicStudioService(StudioRepository studioRepository, PricingRuleRepository pricingRuleRepository,
                               StudioImageRepository studioImageRepository,
                               StudioEquipmentRepository equipmentRepository) {
        this.studioRepository = studioRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.studioImageRepository = studioImageRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<StudioSummary> search(String q, String city, String category, Integer minCapacity,
                                              BigDecimal minPrice, BigDecimal maxPrice, List<Long> amenityIds,
                                              String sort, int page, int size) {
    	
    	System.out.println("q->{} city->{} category->{} minCapacity->{} minPrice->{} maxPrice->{} amenityIds->{} "+q+" "+city+" "+category+" "+minCapacity+" "+minPrice+" "+maxPrice+" "+amenityIds);
        Sort order = switch (sort == null ? "newest" : sort.toLowerCase()) {
            case "newest" -> Sort.by(Sort.Direction.DESC, "createdAt");
            case "name" -> Sort.by(Sort.Direction.ASC, "name");
            case "rating" -> Sort.by(Sort.Direction.DESC, "avgRating").and(Sort.by(Sort.Direction.DESC, "reviewCount"));
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "sort must be 'newest', 'name' or 'rating'");
        };
        Specification<Studio> spec = visible(q, city, category, minCapacity, minPrice, maxPrice, amenityIds);
        var result = studioRepository.findAll(spec, Paging.of(page, size, order));

        // One query for the prices of the whole page.
        List<Long> ids = result.getContent().stream().map(Studio::getId).toList();
        Map<Long, BigDecimal> prices = new HashMap<>();
        if (!ids.isEmpty()) {
            pricingRuleRepository.findByStudioIdInAndRuleType(ids, PricingRuleType.DEFAULT)
                    .forEach(rule -> prices.put(rule.getStudioId(), rule.getHourlyPrice()));
        }
        return PageResponse.from(result, studio -> StudioSummary.from(studio, prices.get(studio.getId())));
    }

    /** The path value is either the studio id or its slug (the website routes use the slug). */
    @Transactional(readOnly = true)
    public StudioDetail get(String idOrSlug) {
        Studio studio = findVisible(idOrSlug);
        List<EquipmentDto> equipment = equipmentRepository.findByStudioIdOrderByIdAsc(studio.getId()).stream()
                .map(EquipmentDto::from).toList();
        return StudioDetail.from(studio, PricingResponse.of(pricingRuleRepository.findByStudioId(studio.getId())),
                equipment);
    }

    /** Serves binary image content stored in the database as BLOB. */
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> getImage(Long imageId) {
        StudioImage image = studioImageRepository.findById(imageId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Image not found"));

        if (image.getImageData() == null || image.getImageData().length == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Image content not found");
        }

        MediaType mediaType = MediaType.IMAGE_JPEG;
        if (image.getContentType() != null && !image.getContentType().isBlank()) {
            try {
                mediaType = MediaType.parseMediaType(image.getContentType());
            } catch (Exception ignored) {
            }
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=2592000")
                .body(image.getImageData());
    }

    /** Published and approved studios only; anything else is "not found". Id or slug. */
    public Studio findVisible(String idOrSlug) {
        Optional<Long> id = parseId(idOrSlug);
        Optional<Studio> studio = id.isPresent() ? studioRepository.findById(id.get())
                : studioRepository.findBySlug(idOrSlug);
        return studio
                .filter(found -> found.getStatus() == StudioStatus.ACTIVE
                        && found.getApprovalStatus() == ApprovalStatus.APPROVED)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
    }

    private Specification<Studio> visible(String q, String city, String category, Integer minCapacity,
                                          BigDecimal minPrice, BigDecimal maxPrice, List<Long> amenityIds) {
        String name = Text.trimToNull(q);
        String cityName = Text.trimToNull(city);
        String categoryName = Text.trimToNull(category);

        return (root, query, cb) -> {
            // Joins on categories and amenities can repeat a studio; distinct keeps one row per studio.
            query.distinct(true);
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("status"), StudioStatus.ACTIVE));
            predicates.add(cb.equal(root.get("approvalStatus"), ApprovalStatus.APPROVED));

            if (name != null) {
                String pattern = "%" + escapeLike(name.toLowerCase()) + "%";
                predicates.add(cb.like(cb.lower(root.get("name")), pattern, '\\'));
            }
            if (cityName != null) {
                predicates.add(cb.equal(cb.lower(root.get("city")), cityName.toLowerCase()));
            }
            if (minCapacity != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("capacity"), minCapacity));
            }
            if (minPrice != null || maxPrice != null) {
                // The price is the normal hourly price. Studios without a price never match a price filter.
                Subquery<Long> priced = query.subquery(Long.class);
                Root<PricingRule> price = priced.from(PricingRule.class);
                List<Predicate> priceConditions = new ArrayList<>();
                priceConditions.add(cb.equal(price.get("studioId"), root.get("id")));
                priceConditions.add(cb.equal(price.get("ruleType"), PricingRuleType.DEFAULT));
                if (minPrice != null) {
                    priceConditions.add(cb.greaterThanOrEqualTo(price.<BigDecimal>get("hourlyPrice"), minPrice));
                }
                if (maxPrice != null) {
                    priceConditions.add(cb.lessThanOrEqualTo(price.<BigDecimal>get("hourlyPrice"), maxPrice));
                }
                priced.select(price.<Long>get("studioId")).where(priceConditions.toArray(new Predicate[0]));
                predicates.add(cb.exists(priced));
            }
            if (categoryName != null) {
                // "MUSIC_RECORDING" and "Music Recording" are the same category.
                Join<Studio, Category> categories = root.join("categories");
                predicates.add(cb.equal(cb.lower(categories.get("name")),
                        categoryName.replace('_', ' ').toLowerCase()));
            }
            if (amenityIds != null) {
                // One join per requested amenity, so a studio must offer all of them.
                for (Long amenityId : amenityIds) {
                    Join<Studio, Amenity> amenities = root.join("amenities");
                    predicates.add(cb.equal(amenities.get("id"), amenityId));
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /** Slugs always end in a random suffix, so a purely numeric path value is an id. */
    private static Optional<Long> parseId(String value) {
        try {
            return Optional.of(Long.parseLong(value));
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
    }
}
