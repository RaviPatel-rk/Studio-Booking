package com.studiobooking.studio.repository;

import java.util.List;

import com.studiobooking.studio.entity.Category;
import com.studiobooking.studio.entity.CategoryStatus;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findByStatusOrderByNameAsc(CategoryStatus status);

    List<Category> findAllByOrderByNameAsc();

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
