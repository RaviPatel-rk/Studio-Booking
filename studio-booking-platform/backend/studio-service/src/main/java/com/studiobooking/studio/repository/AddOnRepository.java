package com.studiobooking.studio.repository;

import java.util.List;

import com.studiobooking.studio.entity.AddOn;
import com.studiobooking.studio.entity.AddOnCategory;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AddOnRepository extends JpaRepository<AddOn, Long> {

    List<AddOn> findByActiveTrueOrderByDisplayOrderAscNameAsc();

    List<AddOn> findByActiveTrueAndCategoryOrderByDisplayOrderAscNameAsc(AddOnCategory category);

    List<AddOn> findAllByOrderByDisplayOrderAscNameAsc();
}
