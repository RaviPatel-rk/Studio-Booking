package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.AddOnRequest;
import com.studiobooking.studio.dto.AddOnResponse;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.AddOnService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Add-on management for the admin panel. The role is checked again behind the gateway. */
@RestController
@RequestMapping("/api/v1/admin/add-ons")
public class AdminAddOnController {

    private static final String USER_ROLES = "X-User-Roles";

    private final AddOnService service;

    public AdminAddOnController(AddOnService service) {
        this.service = service;
    }

    @GetMapping
    public List<AddOnResponse> list(@RequestHeader(value = USER_ROLES, required = false) String roles) {
        CallerContext.requireAdmin(roles);
        return service.adminList();
    }

    @PostMapping
    public ResponseEntity<AddOnResponse> create(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                                @Valid @RequestBody AddOnRequest request) {
        CallerContext.requireAdmin(roles);
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public AddOnResponse update(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                @PathVariable Long id,
                                @Valid @RequestBody AddOnRequest request) {
        CallerContext.requireAdmin(roles);
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@RequestHeader(value = USER_ROLES, required = false) String roles,
                                       @PathVariable Long id) {
        CallerContext.requireAdmin(roles);
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
