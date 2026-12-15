-- In-app notifications. Kept simple on purpose:
--   * One row per user and event. read_at is NULL until the user opens it.
--   * booking_id is a plain number (no foreign key) so a notification outlives nothing it needs.
--   * type examples: BOOKING_CONFIRMED, NEW_BOOKING, BOOKING_CANCELLED, BOOKING_COMPLETED, BOOKING_EXPIRED,
--     BOOKING_REMINDER. The reminder job checks (user_id, booking_id, type) so a reminder is sent only once.
CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL,
    type       VARCHAR(40)  NOT NULL,
    title      VARCHAR(200) NOT NULL,
    message    VARCHAR(500) NOT NULL,
    booking_id BIGINT,
    read_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_booking_type ON notifications(booking_id, type);
