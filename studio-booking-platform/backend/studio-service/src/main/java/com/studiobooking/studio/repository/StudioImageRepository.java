package com.studiobooking.studio.repository;

import java.util.Optional;

import com.studiobooking.studio.entity.StudioImage;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudioImageRepository extends JpaRepository<StudioImage, Long> {
    Optional<StudioImage> findByIdAndStudioId(Long id, Long studioId);
}
