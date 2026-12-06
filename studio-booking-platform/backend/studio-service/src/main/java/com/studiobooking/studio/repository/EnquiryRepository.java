package com.studiobooking.studio.repository;

import com.studiobooking.studio.entity.Enquiry;
import com.studiobooking.studio.entity.EnquiryStatus;
import com.studiobooking.studio.entity.EnquiryType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {

    @EntityGraph(attributePaths = "addOns")
    Page<Enquiry> findByStatusAndType(EnquiryStatus status, EnquiryType type, Pageable pageable);

    @EntityGraph(attributePaths = "addOns")
    Page<Enquiry> findByStatus(EnquiryStatus status, Pageable pageable);

    @EntityGraph(attributePaths = "addOns")
    Page<Enquiry> findByType(EnquiryType type, Pageable pageable);

    @EntityGraph(attributePaths = "addOns")
    Page<Enquiry> findAllBy(Pageable pageable);

    long countByStatus(EnquiryStatus status);
}
