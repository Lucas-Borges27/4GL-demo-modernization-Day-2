package com.informix.demo.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Pedido não pago no relatório de contas a receber. {@code amount} é a soma de items.total_price do pedido.
 * Origem: d4_report.4gl:227-231 (AFTER GROUP OF r.order_num)
 */
public record ArOrderDTO(
        Integer orderNum,
        LocalDate orderDate,
        LocalDate shipDate,
        BigDecimal amount
) {
}
