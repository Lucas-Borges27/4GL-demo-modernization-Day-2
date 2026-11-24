package com.informix.demo.dto;

import com.informix.demo.domain.Order;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * DTO com visualização completa do pedido.
 * Origem: orderform.per, d4_orders.4gl:234-300
 */
public record OrderDTO(
        Integer orderNum,
        LocalDate orderDate,
        Integer customerNum,
        CustomerDTO customer,
        String poNum,
        String shipInstruct,
        String backlog,
        LocalDate shipDate,
        BigDecimal shipWeight,
        BigDecimal shipCharge,
        LocalDate paidDate,
        List<OrderItemDTO> items,
        BigDecimal itemsSubtotal,
        BigDecimal runningTotalWithTaxAndShipping
) {
    public static OrderDTO fromEntity(Order order, CustomerDTO customer, List<OrderItemDTO> items,
                                      BigDecimal itemsSubtotal, BigDecimal runningTotalWithTaxAndShipping) {
        if (order == null) return null;
        return new OrderDTO(
                order.getOrderNum(),
                order.getOrderDate(),
                order.getCustomerNum(),
                customer,
                order.getPoNum() != null ? order.getPoNum().trim() : null,
                order.getShipInstruct() != null ? order.getShipInstruct().trim() : null,
                order.getBacklog() != null ? order.getBacklog().trim() : null,
                order.getShipDate(),
                order.getShipWeight(),
                order.getShipCharge(),
                order.getPaidDate(),
                items,
                itemsSubtotal,
                runningTotalWithTaxAndShipping
        );
    }
}
