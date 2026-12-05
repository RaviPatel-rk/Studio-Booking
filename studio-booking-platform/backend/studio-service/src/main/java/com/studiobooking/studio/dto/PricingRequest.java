package com.studiobooking.studio.dto;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Saving replaces the whole price list. Bands are optional. */
public record PricingRequest(
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal defaultHourlyPrice,
        @Size(max = 20) @Valid List<PriceBand> bands) {
}
