-- Reviews (PDF section on ratings), favorites and the equipment list of a studio.
-- Differences from the PDF, kept on purpose to stay simple:
--   * BIGSERIAL keys, like the earlier migrations.
--   * One review per booking (UNIQUE booking_id). Only a COMPLETED booking of the customer can be reviewed;
--     that check is done in the service against booking-service, so there is no foreign key to bookings.
--   * An admin can hide a review (status HIDDEN); hidden reviews are not shown and not counted in the rating.
--   * Equipment is a plain list of names with an optional note. It has no price: it is informational.
--   * The average rating and review count are stored on the studio (kept up to date by the review service),
--     so search can sort by rating with a plain column.
-- All tables are removed with the studio (ON DELETE CASCADE), so an owner can still delete a draft.

ALTER TABLE studios
    ADD COLUMN avg_rating   NUMERIC(3,2) NOT NULL DEFAULT 0,
    ADD COLUMN review_count INTEGER      NOT NULL DEFAULT 0;

CREATE TABLE reviews (
    id          BIGSERIAL PRIMARY KEY,
    studio_id   BIGINT       NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
    booking_id  BIGINT       NOT NULL UNIQUE,
    customer_id BIGINT       NOT NULL,
    rating      INTEGER      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     VARCHAR(2000),
    status      VARCHAR(30)  NOT NULL DEFAULT 'VISIBLE',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_reviews_studio_status ON reviews(studio_id, status);
CREATE INDEX idx_reviews_status_created ON reviews(status, created_at);

CREATE TABLE favorites (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL,
    studio_id  BIGINT      NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, studio_id)
);
CREATE INDEX idx_favorites_user_id ON favorites(user_id);

CREATE TABLE studio_equipment (
    id          BIGSERIAL PRIMARY KEY,
    studio_id   BIGINT       NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    description VARCHAR(255)
);
CREATE INDEX idx_studio_equipment_studio_id ON studio_equipment(studio_id);
