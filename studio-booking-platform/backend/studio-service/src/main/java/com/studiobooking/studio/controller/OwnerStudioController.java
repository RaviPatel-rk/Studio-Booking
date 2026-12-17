package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.ImageRequest;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.dto.StudioRequest;
import com.studiobooking.studio.dto.StudioResponse;
import com.studiobooking.studio.dto.StudioStatusRequest;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.OwnerStudioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** The gateway already requires OWNER for /api/v1/owner/**; the role is checked again here. */
@RestController
@RequestMapping("/api/v1/owner/studios")
public class OwnerStudioController {

    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final OwnerStudioService service;

    public OwnerStudioController(OwnerStudioService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<StudioResponse> create(@RequestHeader(value = USER_ID, required = false) String userId,
                                                 @RequestHeader(value = USER_ROLES, required = false) String roles,
                                                 @Valid @RequestBody StudioRequest request) {
        Long ownerId = CallerContext.requireOwner(userId, roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(ownerId, request));
    }

    @GetMapping
    public PageResponse<StudioResponse> list(@RequestHeader(value = USER_ID, required = false) String userId,
                                             @RequestHeader(value = USER_ROLES, required = false) String roles,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        return service.list(CallerContext.requireOwner(userId, roles), page, size);
    }

    /**
     * Returns only the number of studios owned by this owner — no image data loaded.
     * GET /api/v1/owner/studios/count
     * Used by the owner dashboard to show the studio count without paying the cost of a full studio list.
     */
    @GetMapping("/count")
    public ResponseEntity<Long> count(@RequestHeader(value = USER_ID, required = false) String userId,
                                      @RequestHeader(value = USER_ROLES, required = false) String roles) {
        return ResponseEntity.ok(service.count(CallerContext.requireOwner(userId, roles)));
    }

    @GetMapping("/{studioId}")
    public StudioResponse get(@RequestHeader(value = USER_ID, required = false) String userId,
                              @RequestHeader(value = USER_ROLES, required = false) String roles,
                              @PathVariable Long studioId) {
        return service.get(CallerContext.requireOwner(userId, roles), studioId);
    }

    @PutMapping("/{studioId}")
    public StudioResponse update(@RequestHeader(value = USER_ID, required = false) String userId,
                                 @RequestHeader(value = USER_ROLES, required = false) String roles,
                                 @PathVariable Long studioId,
                                 @Valid @RequestBody StudioRequest request) {
        return service.update(CallerContext.requireOwner(userId, roles), studioId, request);
    }

    @DeleteMapping("/{studioId}")
    public ResponseEntity<Void> delete(@RequestHeader(value = USER_ID, required = false) String userId,
                                       @RequestHeader(value = USER_ROLES, required = false) String roles,
                                       @PathVariable Long studioId) {
        service.delete(CallerContext.requireOwner(userId, roles), studioId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{studioId}/status")
    public StudioResponse updateStatus(@RequestHeader(value = USER_ID, required = false) String userId,
                                       @RequestHeader(value = USER_ROLES, required = false) String roles,
                                       @PathVariable Long studioId,
                                       @Valid @RequestBody StudioStatusRequest request) {
        return service.updateStatus(CallerContext.requireOwner(userId, roles), studioId, request.status());
    }

    /** Adds an image via hosted URL. */
    @PostMapping("/{studioId}/images")
    public ResponseEntity<StudioResponse> addImage(@RequestHeader(value = USER_ID, required = false) String userId,
                                                   @RequestHeader(value = USER_ROLES, required = false) String roles,
                                                   @PathVariable Long studioId,
                                                   @Valid @RequestBody ImageRequest request) {
        Long ownerId = CallerContext.requireOwner(userId, roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addImage(ownerId, studioId, request));
    }

    /** Uploads one or more image files directly into DB as BLOBs. */
    @PostMapping(value = "/{studioId}/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<StudioResponse> uploadImages(@RequestHeader(value = USER_ID, required = false) String userId,
                                                       @RequestHeader(value = USER_ROLES, required = false) String roles,
                                                       @PathVariable Long studioId,
                                                       @RequestParam("files") List<MultipartFile> files,
                                                       @RequestParam(value = "primary", required = false, defaultValue = "false") boolean primary) {
        Long ownerId = CallerContext.requireOwner(userId, roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.uploadImages(ownerId, studioId, files, primary));
    }

    /** Sets a specific image as the primary image for the studio. */
    @PatchMapping("/{studioId}/images/{imageId}/primary")
    public StudioResponse setPrimaryImage(@RequestHeader(value = USER_ID, required = false) String userId,
                                          @RequestHeader(value = USER_ROLES, required = false) String roles,
                                          @PathVariable Long studioId,
                                          @PathVariable Long imageId) {
        return service.setPrimaryImage(CallerContext.requireOwner(userId, roles), studioId, imageId);
    }

    @DeleteMapping("/{studioId}/images/{imageId}")
    public StudioResponse removeImage(@RequestHeader(value = USER_ID, required = false) String userId,
                                      @RequestHeader(value = USER_ROLES, required = false) String roles,
                                      @PathVariable Long studioId,
                                      @PathVariable Long imageId) {
        return service.removeImage(CallerContext.requireOwner(userId, roles), studioId, imageId);
    }
}
