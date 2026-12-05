package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.AmenityRequest;
import com.studiobooking.studio.dto.AmenityResponse;
import com.studiobooking.studio.dto.CategoryRequest;
import com.studiobooking.studio.dto.CategoryResponse;
import com.studiobooking.studio.dto.CategoryStatusRequest;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.CatalogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Category and amenity management (admin panel, section 3.9). The role is checked again behind the gateway. */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminCatalogController {

    private static final String USER_ROLES = "X-User-Roles";

    private final CatalogService service;

    public AdminCatalogController(CatalogService service) {
        this.service = service;
    }

    /** Includes inactive categories, unlike the public list. */
    @GetMapping("/categories")
    public List<CategoryResponse> categories(@RequestHeader(value = USER_ROLES, required = false) String roles) {
        CallerContext.requireAdmin(roles);
        return service.allCategories();
    }

    @PostMapping("/categories")
    public ResponseEntity<CategoryResponse> createCategory(
            @RequestHeader(value = USER_ROLES, required = false) String roles,
            @Valid @RequestBody CategoryRequest request) {
        CallerContext.requireAdmin(roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createCategory(request));
    }

    @PutMapping("/categories/{id}")
    public CategoryResponse updateCategory(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                           @PathVariable Long id,
                                           @Valid @RequestBody CategoryRequest request) {
        CallerContext.requireAdmin(roles);
        return service.updateCategory(id, request);
    }

    @PatchMapping("/categories/{id}/status")
    public CategoryResponse updateCategoryStatus(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                                 @PathVariable Long id,
                                                 @Valid @RequestBody CategoryStatusRequest request) {
        CallerContext.requireAdmin(roles);
        return service.updateCategoryStatus(id, request.status());
    }

    @PostMapping("/amenities")
    public ResponseEntity<AmenityResponse> createAmenity(
            @RequestHeader(value = USER_ROLES, required = false) String roles,
            @Valid @RequestBody AmenityRequest request) {
        CallerContext.requireAdmin(roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createAmenity(request));
    }

    @PutMapping("/amenities/{id}")
    public AmenityResponse updateAmenity(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                         @PathVariable Long id,
                                         @Valid @RequestBody AmenityRequest request) {
        CallerContext.requireAdmin(roles);
        return service.updateAmenity(id, request);
    }

    @DeleteMapping("/amenities/{id}")
    public ResponseEntity<Void> deleteAmenity(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                              @PathVariable Long id) {
        CallerContext.requireAdmin(roles);
        service.deleteAmenity(id);
        return ResponseEntity.noContent().build();
    }
}
