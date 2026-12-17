-- payment-service V1: payments table, payout tracking and reporting.
-- Flyway history table: flyway_history_payment (see payment-service.properties).
-- All amounts are in INR rupees. Razorpay works in paise; the service converts before each call.

CREATE TABLE payments (
    id               BIGSERIAL        PRIMARY KEY,
    booking_id       BIGINT           NOT NULL,
    studio_id        BIGINT           NOT NULL,
    customer_id      BIGINT           NOT NULL,
    owner_id         BIGINT           NOT NULL,

    -- Razorpay identifiers (null until the step they belong to is reached)
    razorpay_order_id    VARCHAR(100),
    razorpay_payment_id  VARCHAR(100),
    razorpay_signature   VARCHAR(256),

    -- Amounts in INR rupees (2 decimal places).
    amount           NUMERIC(12, 2)   NOT NULL,
    -- Platform commission rate at the time of payment (0.00 to 1.00).
    commission_rate  NUMERIC(5, 4)    NOT NULL DEFAULT 0.1000,
    -- commission_amount = amount * commission_rate, computed on confirm.
    commission_amount NUMERIC(12, 2),
    -- owner_payout = amount - commission_amount, computed on confirm.
    owner_payout     NUMERIC(12, 2),
    currency         VARCHAR(3)       NOT NULL DEFAULT 'INR',

    status           VARCHAR(30)      NOT NULL DEFAULT 'CREATED',
    -- CREATED → PENDING (order created at Razorpay) → CAPTURED (webhook verified) → REFUNDED / FAILED

    -- Refund fields (populated when REFUNDED).
    refund_amount    NUMERIC(12, 2),
    refund_reason    TEXT,
    refunded_at      TIMESTAMPTZ,
    razorpay_refund_id VARCHAR(100),

    -- Payout tracking: when owner_payout was actually transferred out (manual or automated).
    payout_at        TIMESTAMPTZ,

    failure_reason   TEXT,
    created_at       TIMESTAMPTZ      NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ      NOT NULL DEFAULT now(),

    CONSTRAINT uq_payment_booking UNIQUE (booking_id),
    CONSTRAINT uq_payment_razorpay_order  UNIQUE (razorpay_order_id),
    CONSTRAINT uq_payment_razorpay_payment UNIQUE (razorpay_payment_id)
);

-- Index for admin lists (most recent first) and owner earnings queries.
CREATE INDEX idx_payment_customer  ON payments (customer_id);
CREATE INDEX idx_payment_owner     ON payments (owner_id);
CREATE INDEX idx_payment_status    ON payments (status);
CREATE INDEX idx_payment_created   ON payments (created_at DESC);
