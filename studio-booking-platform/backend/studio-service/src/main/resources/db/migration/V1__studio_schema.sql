-- Sections 7.2 and 7.3 of the requirements: studios, studio_images, categories, studio_categories,
-- amenities, studio_amenities.
-- Primary keys are BIGSERIAL (Java Long), as in the ER diagram, instead of the PDF's UUID.
-- studios.owner_id has no foreign key on purpose: users live in auth-service's own database.

CREATE TABLE categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    status      VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE amenities (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE studios (
    id                  BIGSERIAL PRIMARY KEY,
    owner_id            BIGINT       NOT NULL,
    name                VARCHAR(200) NOT NULL,
    slug                VARCHAR(250) UNIQUE,
    description         TEXT,
    address_line1       VARCHAR(255),
    address_line2       VARCHAR(255),
    city                VARCHAR(100) NOT NULL,
    state               VARCHAR(100) NOT NULL,
    postal_code         VARCHAR(10),
    country             VARCHAR(100) DEFAULT 'India',
    latitude            DECIMAL(10,7),
    longitude           DECIMAL(10,7),
    capacity            INTEGER,
    area_sqft           DECIMAL(10,2),
    status              VARCHAR(30)  NOT NULL DEFAULT 'DRAFT',
    approval_status     VARCHAR(30)  NOT NULL DEFAULT 'PENDING',
    cancellation_policy TEXT,
    timezone            VARCHAR(50)  DEFAULT 'Asia/Kolkata',
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_studios_owner_id ON studios(owner_id);
CREATE INDEX idx_studios_city_lower ON studios(lower(city));
CREATE INDEX idx_studios_status_approval ON studios(status, approval_status);

CREATE TABLE studio_images (
    id            BIGSERIAL PRIMARY KEY,
    studio_id     BIGINT  NOT NULL REFERENCES studios(id),
    image_url     TEXT    NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary    BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX idx_studio_images_studio_id ON studio_images(studio_id);

CREATE TABLE studio_categories (
    studio_id   BIGINT NOT NULL REFERENCES studios(id),
    category_id BIGINT NOT NULL REFERENCES categories(id),
    PRIMARY KEY (studio_id, category_id)
);

CREATE TABLE studio_amenities (
    studio_id  BIGINT NOT NULL REFERENCES studios(id),
    amenity_id BIGINT NOT NULL REFERENCES amenities(id),
    PRIMARY KEY (studio_id, amenity_id)
);

-- Target studio categories from section 1 of the requirements. Admins manage the list afterwards.
INSERT INTO categories (name, description) VALUES
    ('Photography', 'Photo shoots and product photography'),
    ('Videography', 'Video shoots and content creation'),
    ('Music Recording', 'Music recording and production'),
    ('Podcasting', 'Podcast and voice recording'),
    ('Dance', 'Dance practice and classes'),
    ('Rehearsal', 'Band, theatre and performance rehearsals'),
    ('Film Production', 'Film and series production'),
    ('Events & Workshops', 'Events, workshops and small gatherings'),
    ('Other', 'Other rentable creative spaces');
