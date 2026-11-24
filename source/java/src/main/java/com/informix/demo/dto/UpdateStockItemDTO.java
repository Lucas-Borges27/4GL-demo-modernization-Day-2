package com.informix.demo.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * DTO para alteração de item de estoque. A chave (stock_num + manu_code) vem da URL e não é alterável.
 * Origem: mkstore4.4gl:125-133 (tabela stock), d4_stock.4gl:32 (update_stock)
 */
public record UpdateStockItemDTO(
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
}
