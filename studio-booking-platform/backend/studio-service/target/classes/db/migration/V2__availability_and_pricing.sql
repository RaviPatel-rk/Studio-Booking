-- Sprint 5: sections 7.4 (availability_rules, blocked_slots) and 7.5 (pricing_rules) of the requirements.
-- Differences from the PDF, kept on purpose to stay simple:
--   * BIGSERIAL keys, like V1.
--   * availability_rules has no "active" flag: the owner saves the whole weekly list at once.
--   * pricing_rules has no fixed_price and no min_duration_minutes: the minimum duration is a studio setting.
-- All three tables are removed with the studio (ON DELETE CASCADE), so an owner can still delete a draft.

-- Booking settings (section 3.3): slot start step, shortest booking and the gap kept around bookings.
ALTER TABLE studios
    ADD COLUMN slot_interval_minutes INTEGER NOT NULL DEFAULT 60,
    ADD COLUMN min_duration_minutes  INTEGER NOT NULL DEFAULT 60,
    ADD COLUMN buffer_minutes        INTEGER NOT NULL DEFAULT 0;

-- Weekly opening hours, in the studio's own timezone. day_of_week: 1 = Monday ... 7 = Sunday.
CREATE TABLE availability_rules (
    id          BIGSERIAL PRIMARY KEY,
    studio_id   BIGINT  NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time  TIME    NOT NULL,
    end_time    TIME    NOT NULL,
    CHECK (start_time < end_time)
);
CREATE INDEX idx_availability_rules_studio_id ON availability_rules(studio_id);

-- Periods the owner closes: holidays, maintenance, private use.
CREATE TABLE blocked_slots (
    id         BIGSERIAL PRIMARY KEY,
    studio_id  BIGINT      NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ NOT NULL,
    end_time   TIMESTAMPTZ NOT NULL,
    reason     TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (start_time < end_time)
);
CREATE INDEX idx_blocked_slots_studio_start ON blocked_slots(studio_id, start_time);

-- rule_type DEFAULT: the normal hourly price (one per studio).
-- rule_type BAND: a different hourly price for a time range, optionally only on one day of the week.
CREATE TABLE pricing_rules (
    id           BIGSERIAL PRIMARY KEY,
    studio_id    BIGINT        NOT NULL REFERENCES studios(id) ON DELETE CASCADE,
    rule_type    VARCHAR(30)   NOT NULL,
    day_of_week  INTEGER CHECK (day_of_week BETWEEN 1 AND 7),
    start_time   TIME,
    end_time     TIME,
    hourly_price NUMERIC(12,2) NOT NULL CHECK (hourly_price > 0),
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_pricing_rules_studio_id ON pricing_rules(studio_id);
