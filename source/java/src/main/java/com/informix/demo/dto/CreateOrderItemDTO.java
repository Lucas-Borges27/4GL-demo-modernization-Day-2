package com.informix.demo.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * DTO para entrada de um item do pedido.
 * Origem: orderform.per:46-52, d4_orders.4gl:62-108
 */
public record CreateOrderItemDTO(
        @NotNull(message = "Stock number is required")
        Integer stockNum,

        @NotBlank(message = "Manufacturer code is required")
        @Size(max = 3, message = "Manufacturer code must not exceed 3 characters")
        String manuCode,

        // RN-17: quantidade 0 é aceita na grade e a linha é ignorada na gravação (d4_orders.4gl:204)
        @NotNull(message = "Quantity is required")
        @Min(value = 0, message = "Quantity must not be negative")
        Integer quantity
) {
    public String normalizedManuCode() {
        return manuCode != null ? manuCode.trim().toUpperCase() : null;
    }
}
