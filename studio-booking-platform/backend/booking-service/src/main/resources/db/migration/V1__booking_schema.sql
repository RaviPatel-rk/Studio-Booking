-- booking-service, sections 3.5 and 5 of the requirements.
-- BIGSERIAL keys, like the other services. studio_id, owner_id and customer_id have no foreign keys because
-- studios and users live in the other services' tables.

-- Needed so the exclusion constraint below can compare the plain studio_id with "=" inside a GiST index.
-- btree_gist is a "trusted" extension (PostgreSQL 13+): the owner of the database may create it.
-- If this line fails, run  CREATE EXTENSION btree_gist;  once in studio_booking as the postgres superuser.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- status: HOLD -> PENDING_PAYMENT -> CONFIRMED -> COMPLETED, or CANCELLED from any of the first three.
-- A HOLD or PENDING_PAYMENT booking stops counting when hold_expires_at has passed (a scheduled job then sets it
-- to CANCELLED). hold_expires_at is cleared when the booking is confirmed.
-- blocked_until = end_time + the studio's buffer at booking time. Two bookings of one studio must not overlap
-- from start_time to blocked_until, so a buffer gap is kept between them.
-- Amounts are INR rupees, like studio-service (payment-service converts to paise for Razorpay).
CREATE TABLE bookings (
    id              BIGSERIAL PRIMARY KEY,
    studio_id       BIGINT        NOT NULL,
    studio_name     VARCHAR(200)  NOT NULL,
    owner_id        BIGINT        NOT NULL,
    customer_id     BIGINT        NOT NULL,
    start_time      TIMESTAMPTZ   NOT NULL,
    end_time        TIMESTAMPTZ   NOT NULL,
    blocked_until   TIMESTAMPTZ   NOT NULL,
    timezone        VARCHAR(50)   NOT NULL,
    total_amount    NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    currency        VARCHAR(3)    NOT NULL,
    status          VARCHAR(20)   NOT NULL
        CHECK (status IN ('HOLD', 'PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'COMPLETED')),
    hold_expires_at TIMESTAMPTZ,
    confirmed_at    TIMESTAMPTZ,
    cancelled_at    TIMESTAMPTZ,
    cancelled_by    VARCHAR(20),
    cancel_reason   VARCHAR(500),
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CHECK (start_time < end_time),
    CHECK (blocked_until >= end_time),
    -- The source of truth against double booking. The application checks first to give a clear message, and
    -- this constraint still stops two requests that race each other.
    CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
        studio_id WITH =,
        tstzrange(start_time, blocked_until) WITH &&
    ) WHERE (status IN ('HOLD', 'PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED'))
);

CREATE INDEX idx_bookings_customer ON bookings(customer_id, created_at DESC);
CREATE INDEX idx_bookings_owner ON bookings(owner_id, start_time);
CREATE INDEX idx_bookings_studio_start ON bookings(studio_id, start_time);
CREATE INDEX idx_bookings_status_hold ON bookings(status, hold_expires_at);
