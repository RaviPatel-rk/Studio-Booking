package com.studiobooking.studio.repository;

import java.util.List;
import java.util.Optional;

import com.studiobooking.studio.entity.Favorite;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    Page<Favorite> findByUserId(Long userId, Pageable pageable);

    List<Favorite> findByUserId(Long userId);

    Optional<Favorite> findByUserIdAndStudioId(Long userId, Long studioId);

    void deleteByUserIdAndStudioId(Long userId, Long studioId);
}
