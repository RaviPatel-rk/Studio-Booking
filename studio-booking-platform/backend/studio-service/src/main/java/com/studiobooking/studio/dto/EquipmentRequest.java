package com.studiobooking.studio.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The whole equipment list. Saving replaces every existing item; an empty list removes them all. */
public record EquipmentRequest(@NotNull @Size(max = 50) @Valid List<EquipmentDto> items) {
}
