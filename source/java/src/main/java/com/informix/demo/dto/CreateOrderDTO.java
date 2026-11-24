package com.informix.demo.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * DTO para criação de pedido com seus itens associados.
 * Origem: orderform.per, d4_orders.4gl:55-108
 */
public record CreateOrderDTO(
        @NotNull(message = "Customer number is required")
        Integer customerNum,

        LocalDate orderDate,

        @Size(max = 10, message = "PO Number must not exceed 10 characters")
        String poNum,

        @Size(max = 40, message = "Shipping instructions must not exceed 40 characters")
        String shipInstruct,

        @NotNull(message = "Order items list cannot be null")
        @NotEmpty(message = "At least one item is required")
        @Size(max = 10, message = "An order cannot have more than 10 items (business rule)")
        List<@Valid CreateOrderItemDTO> items
) {
    public LocalDate effectiveOrderDate() {
        return orderDate != null ? orderDate : LocalDate.now();
    }
}
