package com.studiobooking.booking.entity;

public enum CancelledBy {
    CUSTOMER,
    OWNER,
    ADMIN,
    /** The hold ran out. */
    SYSTEM
}
