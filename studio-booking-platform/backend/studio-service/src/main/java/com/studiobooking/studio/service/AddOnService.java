package com.studiobooking.studio.service;

import java.util.List;

import com.studiobooking.studio.dto.AddOnRequest;
import com.studiobooking.studio.dto.AddOnResponse;
import com.studiobooking.studio.entity.AddOn;
import com.studiobooking.studio.entity.AddOnCategory;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.AddOnRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The add-on catalogue: a public active list, plus admin management. */
@Service
public class AddOnService {

    private final AddOnRepository repository;

    public AddOnService(AddOnRepository repository) {
        this.repository = repository;
    }

    /** Active add-ons for the public catalogue, optionally filtered to one category. */
    @Transactional(readOnly = true)
    public List<AddOnResponse> publicList(AddOnCategory category) {
        List<AddOn> found = category == null
                ? repository.findByActiveTrueOrderByDisplayOrderAscNameAsc()
                : repository.findByActiveTrueAndCategoryOrderByDisplayOrderAscNameAsc(category);
        return AddOnResponse.listOf(found);
    }

    /** Everything, including inactive, for the admin panel. */
    @Transactional(readOnly = true)
    public List<AddOnResponse> adminList() {
        return AddOnResponse.listOf(repository.findAllByOrderByDisplayOrderAscNameAsc());
    }

    @Transactional
    public AddOnResponse create(AddOnRequest request) {
        AddOn addOn = new AddOn();
        apply(addOn, request);
        return AddOnResponse.from(repository.save(addOn));
    }

    @Transactional
    public AddOnResponse update(Long id, AddOnRequest request) {
        AddOn addOn = repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Add-on not found"));
        apply(addOn, request);
        return AddOnResponse.from(repository.save(addOn));
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Add-on not found");
        }
        repository.deleteById(id);
    }

    private void apply(AddOn addOn, AddOnRequest request) {
        addOn.setName(request.name().trim());
        addOn.setCategory(request.category());
        addOn.setDescription(request.description());
        addOn.setPriceAmount(request.priceAmount());
        addOn.setPriceUnit(request.priceUnit());
        addOn.setImageUrl(request.imageUrl());
        addOn.setActive(request.active() == null || request.active());
        addOn.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
    }
}
