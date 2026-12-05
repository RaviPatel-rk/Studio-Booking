package com.studiobooking.auth.util;

import java.util.Locale;

/** Emails are stored in lower case, phones without spaces or dashes, so lookups and unique checks agree. */
public final class Identifiers {

    private Identifiers() {
    }

    public static boolean isEmail(String identifier) {
        return identifier.contains("@");
    }

    /** Returns null for null or blank input. */
    public static String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public static String normalizePhone(String phone) {
        return phone.trim().replaceAll("[\\s-]", "");
    }

    /** Email or phone, normalised the same way registration stores it. */
    public static String normalize(String identifier) {
        return isEmail(identifier) ? normalizeEmail(identifier) : normalizePhone(identifier);
    }

    /** For logs: keeps the first two characters only. */
    public static String mask(String identifier) {
        if (identifier == null || identifier.length() <= 2) {
            return "***";
        }
        return identifier.substring(0, 2) + "***";
    }
}
