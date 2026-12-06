package com.studiobooking.studio.service;

import java.util.List;

import com.studiobooking.studio.dto.EnquiryRequest;
import com.studiobooking.studio.dto.EnquiryResponse;
import com.studiobooking.studio.dto.PageResponse;
import com.studiobooking.studio.entity.AddOn;
import com.studiobooking.studio.entity.Enquiry;
import com.studiobooking.studio.entity.EnquiryStatus;
import com.studiobooking.studio.entity.EnquiryType;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AddOnRepository;
import com.studiobooking.studio.repository.EnquiryRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/** Takes in live-location and add-on enquiries, and serves them to the admin. */
@Service
public class EnquiryService {

    private static final int MAX_ADD_ONS = 20;

    private final EnquiryRepository enquiries;
    private final AddOnRepository addOns;

    public EnquiryService(EnquiryRepository enquiries, AddOnRepository addOns) {
        this.enquiries = enquiries;
        this.addOns = addOns;
    }

    /** `userId` is the logged-in sender, or null for a guest. Returns the saved enquiry. */
    @Transactional
    public EnquiryResponse create(EnquiryRequest request, Long userId) {
        Enquiry enquiry = new Enquiry();
        enquiry.setType(request.type());
        enquiry.setStatus(EnquiryStatus.NEW);
        enquiry.setContactName(request.contactName().trim());
        enquiry.setContactPhone(request.contactPhone().trim());
        enquiry.setContactEmail(blankToNull(request.contactEmail()));
        enquiry.setUserId(userId);
        enquiry.setCity(blankToNull(request.city()));
        enquiry.setStartDate(request.startDate());
        enquiry.setEndDate(request.endDate());
        enquiry.setBudget(blankToNull(request.budget()));
        enquiry.setStudioId(request.studioId());
        enquiry.setMessage(blankToNull(request.message()));

        if (request.startDate() != null && request.endDate() != null
                && request.endDate().isBefore(request.startDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The end date cannot be before the start date");
        }

        if (request.type() == EnquiryType.LIVE_LOCATION) {
            if (!StringUtils.hasText(request.locationType())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Tell us what kind of location you need");
            }
            enquiry.setLocationType(request.locationType().trim());
        } else {
            List<Long> ids = request.addOnIds();
            if (ids == null || ids.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Pick at least one add-on");
            }
            if (ids.size() > MAX_ADD_ONS) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Too many add-ons in one enquiry");
            }
            List<AddOn> resolved = addOns.findAllById(ids.stream().distinct().toList());
            if (resolved.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "None of the chosen add-ons are available");
            }
            resolved.stream().filter(AddOn::isActive).forEach(enquiry.getAddOns()::add);
            if (enquiry.getAddOns().isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "The chosen add-ons are no longer available");
            }
        }

        return EnquiryResponse.from(enquiries.save(enquiry));
    }

    @Transactional(readOnly = true)
    public PageResponse<EnquiryResponse> adminList(EnquiryStatus status, EnquiryType type, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = (status != null && type != null) ? enquiries.findByStatusAndType(status, type, pageable)
                : status != null ? enquiries.findByStatus(status, pageable)
                : type != null ? enquiries.findByType(type, pageable)
                : enquiries.findAllBy(pageable);
        return PageResponse.from(result, EnquiryResponse::from);
    }

    @Transactional
    public EnquiryResponse updateStatus(Long id, EnquiryStatus status) {
        Enquiry enquiry = enquiries.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Enquiry not found"));
        enquiry.setStatus(status);
        return EnquiryResponse.from(enquiries.save(enquiry));
    }

    @Transactional(readOnly = true)
    public long countNew() {
        return enquiries.countByStatus(EnquiryStatus.NEW);
    }

    private static String blankToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
