package com.studiobooking.studio.repository;

import java.util.List;

import com.studiobooking.studio.entity.StudioEquipment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudioEquipmentRepository extends JpaRepository<StudioEquipment, Long> {

    List<StudioEquipment> findByStudioIdOrderByIdAsc(Long studioId);

    void deleteByStudioId(Long studioId);
}
