package com.studiobooking.studio.service;

import java.util.List;

import com.studiobooking.studio.dto.AmenityRequest;
import com.studiobooking.studio.dto.AmenityResponse;
import com.studiobooking.studio.dto.CategoryRequest;
import com.studiobooking.studio.dto.CategoryResponse;
import com.studiobooking.studio.entity.Amenity;
import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.CategoryStatus;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AmenityRepository;
import com.studiobooking.studio.repository.CategoryRepository;
import com.studiobooking.studio.util.Text;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Categories and amenities: public read lists and the admin management behind them. */
@Service
public class CatalogService {

    private final CategoryRepository categoryRepository;
    private final AmenityRepository amenityRepository;

    public CatalogService(CategoryRepository categoryRepository, AmenityRepository amenityRepository) {
        this.categoryRepository = categoryRepository;
        this.amenityRepository = amenityRepository;
    }

    /** Public list: only categories that can still be chosen. */
    @Transactional(readOnly = true)
    public List<CategoryResponse> activeCategories() {
        return categoryRepository.findByStatusOrderByNameAsc(CategoryStatus.ACTIVE).stream()
                .map(CategoryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> allCategories() {
        return categoryRepository.findAllByOrderByNameAsc().stream().map(CategoryResponse::from).toList();
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "A category with this name already exists");
        }
        Category category = new Category();
        category.setName(name);
        category.setDescription(Text.trimToNull(request.description()));
        return CategoryResponse.from(categoryRepository.saveAndFlush(category));
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) {
        Category category = findCategory(id);
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "A category with this name already exists");
        }
        category.setName(name);
        category.setDescription(Text.trimToNull(request.description()));
        categoryRepository.flush();
        return CategoryResponse.from(category);
    }

    /** Categories are deactivated, not deleted, so existing studios keep their history. */
    @Transactional
    public CategoryResponse updateCategoryStatus(Long id, CategoryStatus status) {
        Category category = findCategory(id);
        category.setStatus(status);
        return CategoryResponse.from(category);
    }

    @Transactional(readOnly = true)
    public List<AmenityResponse> amenities() {
        return amenityRepository.findAllByOrderByNameAsc().stream().map(AmenityResponse::from).toList();
    }

    @Transactional
    public AmenityResponse createAmenity(AmenityRequest request) {
        String name = request.name().trim();
        if (amenityRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "An amenity with this name already exists");
        }
        Amenity amenity = new Amenity();
        amenity.setName(name);
        return AmenityResponse.from(amenityRepository.saveAndFlush(amenity));
    }

    @Transactional
    public AmenityResponse updateAmenity(Long id, AmenityRequest request) {
        Amenity amenity = findAmenity(id);
        String name = request.name().trim();
        if (amenityRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "An amenity with this name already exists");
        }
        amenity.setName(name);
        amenityRepository.flush();
        return AmenityResponse.from(amenity);
    }

    /** Fails with 409 (foreign key) while any studio still uses the amenity. */
    @Transactional
    public void deleteAmenity(Long id) {
        amenityRepository.delete(findAmenity(id));
        amenityRepository.flush();
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private Amenity findAmenity(Long id) {
        return amenityRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Amenity not found"));
    }
}
