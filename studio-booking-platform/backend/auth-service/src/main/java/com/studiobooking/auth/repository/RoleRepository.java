package com.studiobooking.auth.repository;

import java.util.Optional;

import com.studiobooking.auth.entity.Role;
import com.studiobooking.auth.entity.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<Role, Long> {

    Optional<Role> findByRoleName(RoleName roleName);
}
