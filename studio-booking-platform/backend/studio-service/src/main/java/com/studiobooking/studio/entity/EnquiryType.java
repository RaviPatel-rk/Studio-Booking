package com.studiobooking.studio.entity;

/** What a visitor is asking us to arrange. */
public enum EnquiryType {
    /** A real place shot on site (hospital, school, bungalow). Not listed by owners; always a custom request. */
    LIVE_LOCATION,
    /** One or more add-ons, on their own or combined with a studio. */
    ADD_ON
}
