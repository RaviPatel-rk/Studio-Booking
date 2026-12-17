package com.studiobooking.studio.service;

import java.io.IOException;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import lombok.extern.slf4j.Slf4j;

import com.studiobooking.studio.dto.ImageRequest;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioRequest;
import com.studiobooking.studio.dto.StudioResponse;
import com.studiobooking.studio.entity.Amenity;
import com.studiobooking.studio.entity.ApprovalStatus;
import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.CategoryStatus;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioImage;
import com.studiobooking.studio.entity.StudioStatus;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AmenityRepository;
import com.studiobooking.studio.repository.CategoryRepository;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Paging;
import com.studiobooking.studio.util.Slugs;
import com.studiobooking.studio.util.Text;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Everything an owner does with their own studios. A studio that belongs to someone else is reported as
 * "not found", so owners cannot probe for ids.
 */
@Slf4j
@Service
public class OwnerStudioService {

    private static final int MAX_IMAGES = 20;
    private static final String DEFAULT_COUNTRY = "India";
    private static final String DEFAULT_TIMEZONE = "Asia/Kolkata";

    private final StudioRepository studioRepository;
    private final CategoryRepository categoryRepository;
    private final AmenityRepository amenityRepository;

    public OwnerStudioService(StudioRepository studioRepository, CategoryRepository categoryRepository,
                              AmenityRepository amenityRepository) {
        this.studioRepository = studioRepository;
        this.categoryRepository = categoryRepository;
        this.amenityRepository = amenityRepository;
    }

    /** New studios start as DRAFT and PENDING approval. The slug is fixed here and never changes with the name. */
    @Transactional
    public StudioResponse create(Long ownerId, StudioRequest request) {
        log.info("OwnerStudioService: creating studio - ownerId={}, name='{}'", ownerId, request.name());
        Studio studio = new Studio();
        studio.setOwnerId(ownerId);
        studio.setSlug(Slugs.withSuffix(request.name()));
        apply(studio, request);
        Studio saved = studioRepository.saveAndFlush(studio);
        log.info("OwnerStudioService: studio created successfully - studioId={}, slug='{}'", saved.getId(), saved.getSlug());
        return StudioResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<StudioResponse> list(Long ownerId, int page, int size) {
        return PageResponse.from(
                studioRepository.findByOwnerId(ownerId, Paging.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))),
                StudioResponse::from);
    }

    /** Returns the total number of studios owned by this owner without loading any studio data. */
    @Transactional(readOnly = true)
    public long count(Long ownerId) {
        return studioRepository.countByOwnerId(ownerId);
    }

    @Transactional(readOnly = true)
    public StudioResponse get(Long ownerId, Long studioId) {
        return StudioResponse.from(findOwned(ownerId, studioId));
    }

    /** Replaces every editable field. Approval status is not touched. */
    @Transactional
    public StudioResponse update(Long ownerId, Long studioId, StudioRequest request) {
        log.info("OwnerStudioService: updating studio - ownerId={}, studioId={}", ownerId, studioId);
        Studio studio = findOwned(ownerId, studioId);
        apply(studio, request);
        studioRepository.flush();
        log.info("OwnerStudioService: studio updated successfully - studioId={}", studioId);
        return StudioResponse.from(studio);
    }

    /** Only drafts can be deleted. A studio that was ever published is deactivated instead. */
    @Transactional
    public void delete(Long ownerId, Long studioId) {
        log.info("OwnerStudioService: delete requested - ownerId={}, studioId={}", ownerId, studioId);
        Studio studio = findOwned(ownerId, studioId);
        if (studio.getStatus() != StudioStatus.DRAFT) {
            log.warn("OwnerStudioService: delete failed - studioId={} is not in DRAFT status", studioId);
            throw new ApiException(HttpStatus.CONFLICT, "Only draft studios can be deleted; deactivate it instead");
        }
        studioRepository.delete(studio);
        log.info("OwnerStudioService: studio deleted successfully - studioId={}", studioId);
    }

    /**
     * The owner can publish (ACTIVE) or take down (INACTIVE). A published studio is public only once an admin has
     * approved it. Publishing a rejected studio sends it back to PENDING for a new review.
     */
    @Transactional
    public StudioResponse updateStatus(Long ownerId, Long studioId, StudioStatus status) {
        log.info("OwnerStudioService: updating status - ownerId={}, studioId={}, status={}", ownerId, studioId, status);
        if (status == StudioStatus.DRAFT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Status can only be set to ACTIVE or INACTIVE");
        }
        Studio studio = findOwned(ownerId, studioId);
        if (status == StudioStatus.ACTIVE && studio.getApprovalStatus() == ApprovalStatus.REJECTED) {
            log.info("OwnerStudioService: republishing rejected studio, resetting approval status to PENDING for studioId={}", studioId);
            studio.setApprovalStatus(ApprovalStatus.PENDING);
        }
        studio.setStatus(status);
        log.info("OwnerStudioService: status updated successfully - studioId={}, status={}", studioId, status);
        return StudioResponse.from(studio);
    }

    /** The first image of a studio becomes its primary image; marking another one primary moves the flag. */
    @Transactional
    public StudioResponse addImage(Long ownerId, Long studioId, ImageRequest request) {
        Studio studio = findOwned(ownerId, studioId);
        List<StudioImage> images = studio.getImages();
        if (images.size() >= MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A studio can have at most " + MAX_IMAGES + " images");
        }

        int nextOrder = images.stream().mapToInt(StudioImage::getDisplayOrder).max().orElse(-1) + 1;
        int displayOrder = request.displayOrder() != null ? request.displayOrder() : nextOrder;
        boolean primary = request.primary() || images.isEmpty();
        if (primary) {
            images.forEach(image -> image.setPrimary(false));
        }
        images.add(new StudioImage(studio, request.imageUrl().trim(), displayOrder, primary));
        return StudioResponse.from(studioRepository.saveAndFlush(studio));
    }

    /** Uploads one or more binary image files and stores them as BLOBs in the database. */
    @Transactional
    public StudioResponse uploadImages(Long ownerId, Long studioId, List<MultipartFile> files, boolean primary) {
        log.info("OwnerStudioService: uploadImages initiated - ownerId={}, studioId={}, count={}",
                ownerId, studioId, files != null ? files.size() : 0);
        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No files uploaded");
        }

        Studio studio = findOwned(ownerId, studioId);
        List<StudioImage> images = studio.getImages();

        long validFileCount = files.stream().filter(f -> f != null && !f.isEmpty()).count();
        if (validFileCount == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded files are empty");
        }

        if (images.size() + validFileCount > MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "A studio can have at most " + MAX_IMAGES + " images. You already have " + images.size());
        }

        int nextOrder = images.stream().mapToInt(StudioImage::getDisplayOrder).max().orElse(-1) + 1;
        boolean shouldSetPrimary = primary || images.isEmpty();

        int orderOffset = 0;
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            String contentType = file.getContentType();
            if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "File " + file.getOriginalFilename() + " is not an image");
            }

            try {
                byte[] bytes = file.getBytes();
                boolean isThisPrimary = shouldSetPrimary && (orderOffset == 0);
                if (isThisPrimary) {
                    images.forEach(img -> img.setPrimary(false));
                }
                StudioImage studioImage = new StudioImage(studio, bytes, contentType, nextOrder + orderOffset, isThisPrimary);
                images.add(studioImage);
                orderOffset++;
            } catch (IOException e) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read uploaded image file");
            }
        }

        Studio saved = studioRepository.saveAndFlush(studio);
        log.info("OwnerStudioService: images uploaded successfully - studioId={}", studioId);
        return StudioResponse.from(saved);
    }

    /** Sets an existing image as primary. */
    @Transactional
    public StudioResponse setPrimaryImage(Long ownerId, Long studioId, Long imageId) {
        Studio studio = findOwned(ownerId, studioId);
        boolean found = false;
        for (StudioImage img : studio.getImages()) {
            if (img.getId().equals(imageId)) {
                img.setPrimary(true);
                found = true;
            } else {
                img.setPrimary(false);
            }
        }
        if (!found) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Image not found");
        }
        studioRepository.flush();
        return StudioResponse.from(studio);
    }

    @Transactional
    public StudioResponse removeImage(Long ownerId, Long studioId, Long imageId) {
        Studio studio = findOwned(ownerId, studioId);
        StudioImage image = studio.getImages().stream()
                .filter(candidate -> candidate.getId().equals(imageId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Image not found"));
        studio.getImages().remove(image);
        if (image.isPrimary()) {
            studio.getImages().stream().findFirst().ifPresent(first -> first.setPrimary(true));
        }
        studioRepository.flush();
        return StudioResponse.from(studio);
    }

    private Studio findOwned(Long ownerId, Long studioId) {
        return studioRepository.findById(studioId)
                .filter(studio -> studio.getOwnerId().equals(ownerId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
    }

    private void apply(Studio studio, StudioRequest request) {
        if ((request.latitude() == null) != (request.longitude() == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Latitude and longitude must be given together");
        }

        studio.setName(request.name().trim());
        studio.setDescription(Text.trimToNull(request.description()));
        studio.setAddressLine1(Text.trimToNull(request.addressLine1()));
        studio.setAddressLine2(Text.trimToNull(request.addressLine2()));
        studio.setCity(request.city().trim());
        studio.setState(request.state().trim());
        studio.setPostalCode(Text.trimToNull(request.postalCode()));
        String country = Text.trimToNull(request.country());
        studio.setCountry(country != null ? country : DEFAULT_COUNTRY);
        studio.setLatitude(request.latitude());
        studio.setLongitude(request.longitude());
        studio.setCapacity(request.capacity());
        studio.setAreaSqft(request.areaSqft());
        studio.setCancellationPolicy(Text.trimToNull(request.cancellationPolicy()));
        studio.setTimezone(resolveTimezone(request.timezone()));

        Set<Category> categories = resolveCategories(studio, request.categoryIds());
        studio.getCategories().clear();
        studio.getCategories().addAll(categories);

        Set<Amenity> amenities = resolveAmenities(request.amenityIds());
        studio.getAmenities().clear();
        studio.getAmenities().addAll(amenities);
    }

    private String resolveTimezone(String requested) {
        String timezone = Text.trimToNull(requested);
        if (timezone == null) {
            return DEFAULT_TIMEZONE;
        }
        if (!ZoneId.getAvailableZoneIds().contains(timezone)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown timezone: " + timezone);
        }
        return timezone;
    }

    /** A category that was deactivated after the studio chose it may stay; new choices must be active. */
    private Set<Category> resolveCategories(Studio studio, Set<Long> ids) {
        List<Category> found = categoryRepository.findAllById(ids);
        if (found.size() != ids.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "One or more categories do not exist");
        }
        Set<Category> alreadyAssigned = studio.getCategories();
        for (Category category : found) {
            if (category.getStatus() != CategoryStatus.ACTIVE && !alreadyAssigned.contains(category)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Category '" + category.getName() + "' is not active");
            }
        }
        return new HashSet<>(found);
    }

    private Set<Amenity> resolveAmenities(Set<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Set.of();
        }
        List<Amenity> found = amenityRepository.findAllById(ids);
        if (found.size() != ids.size()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "One or more amenities do not exist");
        }
        return new HashSet<>(found);
    }
}
