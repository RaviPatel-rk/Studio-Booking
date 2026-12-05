package com.studiobooking.studio.util;

public final class Text {

    private Text() {
    }

    /** Trims; blank or null becomes null. */
    public static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
