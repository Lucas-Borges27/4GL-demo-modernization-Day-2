package com.informix.demo.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * DTO para inclusão de item de estoque.
 * Origem: mkstore4.4gl:125-133 (tabela stock), d4_stock.4gl:22 (add_stock)
 */
public record CreateStockItemDTO(
        @NotNull(message = "Stock number is required")
        @Min(value = 1, message = "Stock number must be greater than zero")
        @Max(value = 32767, message = "Stock number must not exceed 32767")
        Integer stockNum,

        @NotBlank(message = "Manufacturer code is required")
        @Size(max = 3, message = "Manufacturer code must not exceed 3 characters")
        String manuCode,

        @Size(max = 15, message = "Description must not exceed 15 characters")
        String description,

        @NotNull(message = "Unit price is required")
        @DecimalMin(value = "0.00", message = "Unit price must not be negative")
        @Digits(integer = 4, fraction = 2, message = "Unit price must have at most 4 integer digits and 2 decimals")
        BigDecimal unitPrice,

        @Size(max = 4, message = "Unit must not exceed 4 characters")
        String unit,

        @Size(max = 15, message = "Unit description must not exceed 15 characters")
        String unitDescr
) {
    public String normalizedManuCode() {
        return manuCode != null ? manuCode.trim().toUpperCase() : null;
    }
}
