package com.studiobooking.auth.dto;

import java.util.Set;

import com.studiobooking.auth.entity.RoleName;
import jakarta.validation.constraints.NotEmpty;

/** Replaces all roles of the user with this set. */
public record UpdateRolesRequest(@NotEmpty Set<RoleName> roles) {
}
