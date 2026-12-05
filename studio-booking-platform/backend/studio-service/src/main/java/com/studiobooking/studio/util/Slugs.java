package com.studiobooking.studio.util;

import java.text.Normalizer;
import java.util.Locale;
import java.util.UUID;

public final class Slugs {

    private static final int MAX_BASE_LENGTH = 200;

    private Slugs() {
    }

    /** Lower-case ASCII words joined by single dashes. Never empty. */
    public static String slugify(String name) {
        String ascii = Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String slug = ascii.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (slug.length() > MAX_BASE_LENGTH) {
            slug = slug.substring(0, MAX_BASE_LENGTH).replaceAll("-+$", "");
        }
        return slug.isEmpty() ? "studio" : slug;
    }

    /** Slug for a new studio: readable base plus 8 random characters, so two studios named alike never collide. */
    public static String withSuffix(String name) {
        return slugify(name) + "-" + UUID.randomUUID().toString().substring(0, 8);
    }
}
