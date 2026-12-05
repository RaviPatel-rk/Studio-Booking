package com.studiobooking.studio.controller;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.studiobooking.studio.dto.AmenityResponse;
import com.studiobooking.studio.dto.AvailabilityResponse;
import com.studiobooking.studio.dto.CategoryResponse;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioDetail;
import com.studiobooking.studio.dto.StudioSummary;
import com.studiobooking.studio.service.AvailabilityService;
import com.studiobooking.studio.service.CatalogService;
import com.studiobooking.studio.service.PublicStudioService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Public at the gateway (GET only): guests can browse without logging in. */
@RestController
@RequestMapping("/api/v1")
public class PublicController {

    private final PublicStudioService studioService;
    private final AvailabilityService availabilityService;
    private final CatalogService catalogService;

    public PublicController(PublicStudioService studioService, AvailabilityService availabilityService,
                            CatalogService catalogService) {
        this.studioService = studioService;
        this.availabilityService = availabilityService;
        this.catalogService = catalogService;
    }

    /**
     * Example: /studios?city=Noida&category=PHOTOGRAPHY&q=loft&minCapacity=10&minPrice=500&maxPrice=5000
     * &amenities=1&amenities=2&sort=newest&page=0&size=20
     */
    @GetMapping("/studios")
    public PageResponse<StudioSummary> search(@RequestParam(required = false) String q,
                                              @RequestParam(required = false) String city,
                                              @RequestParam(required = false) String category,
                                              @RequestParam(required = false) Integer minCapacity,
                                              @RequestParam(required = false) BigDecimal minPrice,
                                              @RequestParam(required = false) BigDecimal maxPrice,
                                              @RequestParam(required = false) List<Long> amenities,
                                              @RequestParam(defaultValue = "newest") String sort,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size) {
        return studioService.search(q, city, category, minCapacity, minPrice, maxPrice, amenities, sort, page, size);
    }

    @GetMapping("/studios/{idOrSlug}")
    public StudioDetail get(@PathVariable String idOrSlug) {
        return studioService.get(idOrSlug);
    }

    /** Serves image binary content stored as BLOB. */
    @GetMapping("/studios/images/{imageId}")
    public ResponseEntity<byte[]> getImage(@PathVariable Long imageId) {
        return studioService.getImage(imageId);
    }

    /** Example: /studios/loft-ab12cd34/availability?date=2026-12-05&durationMinutes=120 */
    @GetMapping("/studios/{idOrSlug}/availability")
    public AvailabilityResponse availability(@PathVariable String idOrSlug,
                                             @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                             @RequestParam(required = false) Integer durationMinutes) {
        return availabilityService.get(idOrSlug, date, durationMinutes);
    }

    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return catalogService.activeCategories();
    }

    @GetMapping("/amenities")
    public List<AmenityResponse> amenities() {
        return catalogService.amenities();
    }
}
