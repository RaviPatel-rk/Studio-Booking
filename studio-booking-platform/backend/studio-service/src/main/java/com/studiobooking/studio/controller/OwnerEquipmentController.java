package com.studiobooking.studio.controller;

import java.util.List;

import com.studiobooking.studio.dto.EquipmentDto;
import com.studiobooking.studio.dto.EquipmentRequest;
import com.studiobooking.studio.security.CallerContext;
import com.studiobooking.studio.service.EquipmentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The gateway already requires OWNER for /api/v1/owner/**; the role is checked again here. */
@RestController
@RequestMapping("/api/v1/owner/studios/{studioId}/equipment")
public class OwnerEquipmentController {

    private static final String USER_ID = "X-User-Id";
    private static final String USER_ROLES = "X-User-Roles";

    private final EquipmentService equipmentService;

    public OwnerEquipmentController(EquipmentService equipmentService) {
        this.equipmentService = equipmentService;
    }

    @GetMapping
    public List<EquipmentDto> get(@RequestHeader(value = USER_ID, required = false) String userId,
                                  @RequestHeader(value = USER_ROLES, required = false) String roles,
                                  @PathVariable Long studioId) {
        return equipmentService.get(CallerContext.requireOwner(userId, roles), studioId);
    }

    /** Replaces the whole list. */
    @PutMapping
    public List<EquipmentDto> save(@RequestHeader(value = USER_ID, required = false) String userId,
                                   @RequestHeader(value = USER_ROLES, required = false) String roles,
                                   @PathVariable Long studioId,
                                   @Valid @RequestBody EquipmentRequest request) {
        return equipmentService.save(CallerContext.requireOwner(userId, roles), studioId, request.items());
    }
}
