-- booking-service notifications: an owner is told when one of their studios is booked or a booking is cancelled.
-- Kept in booking-service because that is where the events happen and where the owner's booking views are served.
-- recipient_user_id has no foreign key: users live in auth-service (same rule as owner_id on bookings).
-- booking_id is a soft link to this service's own bookings table; left without an FK so a booking can be hard
-- deleted later without stranding the notification, which is informational.
CREATE TABLE notifications (
    id                BIGSERIAL PRIMARY KEY,
    recipient_user_id BIGINT       NOT NULL,
    type              VARCHAR(40)  NOT NULL
        CHECK (type IN ('BOOKING_CONFIRMED', 'BOOKING_CANCELLED')),
    title             VARCHAR(140) NOT NULL,
    body              VARCHAR(400) NOT NULL,
    booking_id        BIGINT,
    is_read           BOOLEAN      NOT NULL DEFAULT FALSE,
    read_at           TIMESTAMPTZ,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- The list is always "this recipient, newest first", and the bell needs a fast count of the unread ones.
CREATE INDEX idx_notifications_recipient ON notifications(recipient_user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications(recipient_user_id) WHERE is_read = FALSE;
