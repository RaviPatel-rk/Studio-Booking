package com.studiobooking.studio.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One piece of equipment the studio offers (for example "Softbox lights"). Informational, no price. */
@Entity
@Table(name = "studio_equipment")
public class StudioEquipment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "studio_id", nullable = false, updatable = false)
    private Long studioId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    protected StudioEquipment() {
    }

    public StudioEquipment(Long studioId, String name, String description) {
        this.studioId = studioId;
        this.name = name;
        this.description = description;
    }

    public Long getId() {
        return id;
    }

    public Long getStudioId() {
        return studioId;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }
}
