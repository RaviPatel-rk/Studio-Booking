package com.studiobooking.studio.service;

import java.util.List;

import com.studiobooking.studio.dto.EquipmentDto;
import com.studiobooking.studio.entity.Studio;
import com.studiobooking.studio.entity.StudioEquipment;
import com.studiobooking.studio.exception.ApiException;
import com.studiobooking.studio.repository.StudioEquipmentRepository;
import com.studiobooking.studio.repository.StudioRepository;
import com.studiobooking.studio.util.Text;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The equipment list of an owner's studio. A studio of someone else is reported as "not found". */
@Service
public class EquipmentService {

    private final StudioRepository studioRepository;
    private final StudioEquipmentRepository equipmentRepository;

    public EquipmentService(StudioRepository studioRepository, StudioEquipmentRepository equipmentRepository) {
        this.studioRepository = studioRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @Transactional(readOnly = true)
    public List<EquipmentDto> get(Long ownerId, Long studioId) {
        findOwned(ownerId, studioId);
        return list(studioId);
    }

    /** Replaces the whole list. */
    @Transactional
    public List<EquipmentDto> save(Long ownerId, Long studioId, List<EquipmentDto> items) {
        findOwned(ownerId, studioId);
        equipmentRepository.deleteByStudioId(studioId);
        equipmentRepository.flush();
        equipmentRepository.saveAll(items.stream()
                .map(item -> new StudioEquipment(studioId, item.name().trim(), Text.trimToNull(item.description())))
                .toList());
        return list(studioId);
    }

    /** Used by the public studio detail. */
    @Transactional(readOnly = true)
    public List<EquipmentDto> list(Long studioId) {
        return equipmentRepository.findByStudioIdOrderByIdAsc(studioId).stream().map(EquipmentDto::from).toList();
    }

    private Studio findOwned(Long ownerId, Long studioId) {
        return studioRepository.findById(studioId)
                .filter(studio -> studio.getOwnerId().equals(ownerId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Studio not found"));
    }
}
