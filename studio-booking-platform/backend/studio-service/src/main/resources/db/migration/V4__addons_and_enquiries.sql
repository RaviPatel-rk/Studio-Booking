-- Add-ons (bookable shoot services like vanity vans and vehicles) and enquiries.
--
-- Add-ons are a priced catalogue the admin manages; anyone can browse them. Live locations are NOT listed by owners
-- here: they are a custom requirement, so a visitor sends an enquiry instead. Add-ons work the same way for now -- a
-- customer picks the ones they want (on their own or alongside a studio) and we fulfil the request. Neither flow
-- touches the booking or payment engine; both land as rows in `enquiries` for the admin to action.

CREATE TABLE add_ons (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    category      VARCHAR(40)  NOT NULL,            -- VANITY_VAN, VEHICLE, EQUIPMENT, CREW, CATERING, OTHER
    description   TEXT,
    -- Nullable: a null price means "on request", shown as such in the UI.
    price_amount  DECIMAL(10,2),
    price_unit    VARCHAR(20)  NOT NULL DEFAULT 'PER_DAY',  -- PER_DAY, PER_HOUR, PER_SHOOT, PER_PERSON
    image_url     VARCHAR(500),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    display_order INTEGER      NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_add_ons_active ON add_ons(active, display_order);

CREATE TABLE enquiries (
    id            BIGSERIAL PRIMARY KEY,
    type          VARCHAR(30)  NOT NULL,            -- LIVE_LOCATION, ADD_ON
    status        VARCHAR(20)  NOT NULL DEFAULT 'NEW',  -- NEW, IN_REVIEW, CONTACTED, CLOSED
    contact_name  VARCHAR(150) NOT NULL,
    contact_phone VARCHAR(20)  NOT NULL,
    contact_email VARCHAR(200),
    -- The auth-service user id if the sender was logged in. No foreign key: users live in another service.
    user_id       BIGINT,
    city          VARCHAR(120),
    -- Live location only: the kind of place wanted (hospital, school, bungalow, ...). Free text.
    location_type VARCHAR(120),
    start_date    DATE,
    end_date      DATE,
    budget        VARCHAR(80),
    -- Optional: the studio this enquiry should be combined with. No foreign key for the same reason as above
    -- (the studio may be removed), and it is only a hint for our team.
    studio_id     BIGINT,
    message       VARCHAR(2000),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_enquiries_status_created ON enquiries(status, created_at DESC);
CREATE INDEX idx_enquiries_type ON enquiries(type);

-- Which add-ons an ADD_ON enquiry asked for.
CREATE TABLE enquiry_add_ons (
    enquiry_id BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
    add_on_id  BIGINT NOT NULL REFERENCES add_ons(id),
    PRIMARY KEY (enquiry_id, add_on_id)
);

-- Seed catalogue. These are our own service offerings (prices we set), not fabricated marketplace data.
INSERT INTO add_ons (name, category, description, price_amount, price_unit, display_order) VALUES
    ('Vanity van (2 rooms)',        'VANITY_VAN', 'Air-conditioned 2-room van with washroom and makeup counters.',        8000,  'PER_DAY', 10),
    ('Vanity van (4 rooms)',        'VANITY_VAN', 'Large 4-room van for lead cast, with makeup, washroom and lounge.',   15000, 'PER_DAY', 20),
    ('Sedan with driver',           'VEHICLE',    'Clean sedan with a driver for cast and crew movement.',               6000,  'PER_DAY', 30),
    ('SUV with driver',             'VEHICLE',    'Seven-seater SUV with a driver for location recces and transport.',   8000,  'PER_DAY', 40),
    ('Camera tracking vehicle',     'VEHICLE',    'Rigged vehicle for moving shots. Shared on request with the DOP.',    NULL,  'PER_DAY', 50),
    ('Diesel generator (25 kVA)',   'EQUIPMENT',  'Silent diesel generator with fuel and an operator.',                  7000,  'PER_DAY', 60),
    ('Light and grip package',      'EQUIPMENT',  'Standard lighting and grip kit delivered to the location.',           12000, 'PER_DAY', 70),
    ('Production assistant',        'CREW',       'An on-set assistant to help the production run the day.',             1500,  'PER_DAY', 80),
    ('On-set catering',             'CATERING',   'Freshly prepared meals and tea for cast and crew.',                   350,   'PER_PERSON', 90);
