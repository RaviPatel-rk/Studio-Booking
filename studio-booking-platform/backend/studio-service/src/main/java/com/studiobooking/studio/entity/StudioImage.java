package com.studiobooking.studio.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "studio_images")
public class StudioImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @Column(name = "image_url")
    private String imageUrl;

    /**
     * Binary image data stored as BYTEA in PostgreSQL.
     * LAZY here means Hibernate will not load these bytes unless getImageData() is called.
     * This prevents every owner-studio list call from pulling megabytes of image data.
     * Note: basic LAZY on byte[] requires Hibernate bytecode enhancement; without it Hibernate
     * silently falls back to EAGER. Add the Hibernate-enhance Maven plugin to studio-service to activate it.
     * Without enhancement this annotation is still harmless and documents intent.
     */
    @jakarta.persistence.Basic(fetch = jakarta.persistence.FetchType.LAZY)
    @Column(name = "image_data")
    private byte[] imageData;

    @Column(name = "content_type", length = 100)
    private String contentType;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "is_primary", nullable = false)
    private boolean primary;

    protected StudioImage() {
    }

    public StudioImage(Studio studio, String imageUrl, int displayOrder, boolean primary) {
        this.studio = studio;
        this.imageUrl = imageUrl;
        this.displayOrder = displayOrder;
        this.primary = primary;
    }

    public StudioImage(Studio studio, byte[] imageData, String contentType, int displayOrder, boolean primary) {
        this.studio = studio;
        this.imageData = imageData;
        this.contentType = contentType;
        this.displayOrder = displayOrder;
        this.primary = primary;
    }

    public Long getId() {
        return id;
    }

    public Studio getStudio() {
        return studio;
    }

    public String getImageUrl() {
        if (imageUrl != null && !imageUrl.isBlank()) {
            return imageUrl;
        }
        if (imageData != null && id != null) {
            return "/api/v1/studios/images/" + id;
        }
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public byte[] getImageData() {
        return imageData;
    }

    public void setImageData(byte[] imageData) {
        this.imageData = imageData;
    }

    public String getContentType() {
        return contentType;
    }

    public void setContentType(String contentType) {
        this.contentType = contentType;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }

    public boolean isPrimary() {
        return primary;
    }

    public void setPrimary(boolean primary) {
        this.primary = primary;
    }
}
