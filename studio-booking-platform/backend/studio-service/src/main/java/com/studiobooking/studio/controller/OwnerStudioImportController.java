package com.studiobooking.studio.controller;

import com.studiobooking.studio.dto.StudioImportResult;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.StudioImportService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Bulk studio upload. Lives under /api/v1/owner/studios, which the gateway already restricts to OWNER; the role is
 * checked again here. Every studio created is owned by the caller and starts as a DRAFT pending approval.
 */
@RestController
@RequestMapping("/api/v1/owner/studios/import")
public class OwnerStudioImportController {

    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final StudioImportService importService;

    public OwnerStudioImportController(StudioImportService importService) {
        this.importService = importService;
    }

    /** The blank spreadsheet to fill in. */
    @GetMapping("/template")
    public ResponseEntity<byte[]> template(@RequestHeader(value = USER_ID, required = false) String userId,
                                           @RequestHeader(value = USER_ROLES, required = false) String roles) {
        CallerContext.requireOwner(userId, roles);
        byte[] body = importService.template();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(XLSX))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("studio-upload-template.xlsx").build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(body);
    }

    /** Upload a filled template. Returns a per-row report; valid rows become DRAFT studios. */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public StudioImportResult upload(@RequestHeader(value = USER_ID, required = false) String userId,
                                     @RequestHeader(value = USER_ROLES, required = false) String roles,
                                     @RequestParam("file") MultipartFile file) {
        Long ownerId = CallerContext.requireOwner(userId, roles);
        return importService.importStudios(ownerId, file);
    }
}
