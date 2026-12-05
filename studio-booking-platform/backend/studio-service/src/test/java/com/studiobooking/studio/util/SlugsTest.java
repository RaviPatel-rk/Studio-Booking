package com.studiobooking.studio.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class SlugsTest {

    @Test
    void slugifyProducesLowerCaseDashSeparatedWords() {
        assertEquals("sunrise-photo-studio", Slugs.slugify("  Sunrise Photo Studio!  "));
    }

    @Test
    void slugifyRemovesAccentsAndSymbols() {
        assertEquals("cafe-sound-lab-2", Slugs.slugify("Café & Sound Lab #2"));
    }

    @Test
    void slugifyNeverReturnsAnEmptyString() {
        assertEquals("studio", Slugs.slugify("!!!"));
        assertEquals("studio", Slugs.slugify("स्टूडियो"));
    }

    @Test
    void slugifyKeepsTheBaseShortEnoughForTheColumn() {
        assertTrue(Slugs.slugify("a".repeat(500)).length() <= 200);
    }

    @Test
    void withSuffixMakesStudiosWithTheSameNameDifferent() {
        String first = Slugs.withSuffix("Loft");
        String second = Slugs.withSuffix("Loft");
        assertTrue(first.startsWith("loft-"));
        assertNotEquals(first, second);
        assertTrue(first.length() <= 250);
    }
}
