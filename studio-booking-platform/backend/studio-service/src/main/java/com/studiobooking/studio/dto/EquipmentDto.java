package com.studiobooking.studio.dto;

import com.studiobooking.studio.entity.StudioEquipment;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** One equipment item, used both in the owner's request and in the responses. */
public record EquipmentDto(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 255) String description) {

    public static EquipmentDto from(StudioEquipment equipment) {
        return new EquipmentDto(equipment.getName(), equipment.getDescription());
    }
}
