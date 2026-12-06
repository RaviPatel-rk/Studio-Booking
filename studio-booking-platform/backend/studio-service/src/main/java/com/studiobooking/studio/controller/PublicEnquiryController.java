package com.studiobooking.studio.controller;

import com.studiobooking.studio.dto.EnquiryRequest;
import com.studiobooking.studio.dto.EnquiryResponse;
import com.studiobooking.studio.service.EnquiryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Submit a live-location or add-on enquiry. Permitted for guests at the gateway, so the user id is optional: the
 * gateway sets X-User-Id only when a valid token is present. A client cannot spoof it - the gateway strips any
 * client-sent copy first.
 */
@RestController
@RequestMapping("/api/v1/enquiries")
public class PublicEnquiryController {

    private static final String USER_ID = "X-User-Id";

    private final EnquiryService service;

    public PublicEnquiryController(EnquiryService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<EnquiryResponse> submit(
            @RequestHeader(value = USER_ID, required = false) Long userId,
            @Valid @RequestBody EnquiryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request, userId));
    }
}
