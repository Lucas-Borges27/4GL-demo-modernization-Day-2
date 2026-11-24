package com.informix.demo.dto;

import com.informix.demo.domain.OrderItem;
import java.math.BigDecimal;

/**
 * DTO para representação de um item de pedido em respostas.
 * Origem: orderform.per, d4_orders.4gl:258
 */
public record OrderItemDTO(
        Integer itemNum,
        Integer stockNum,
        String manuCode,
        String description,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal totalPrice
) {
    public static OrderItemDTO fromEntity(OrderItem item, String description, BigDecimal unitPrice) {
        if (item == null) return null;
        return new OrderItemDTO(
                item.getId() != null ? item.getId().getItemNum() : null,
                item.getStockNum(),
                item.getManuCode() != null ? item.getManuCode().trim() : null,
                description != null ? description.trim() : null,
                item.getQuantity(),
                unitPrice,
                item.getTotalPrice()
        );
    }
}
