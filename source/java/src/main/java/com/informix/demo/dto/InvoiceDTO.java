package com.informix.demo.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Fatura comercial de um pedido.
 * <p>
 * {@code shippingCharge} é o frete CALCULADO (3,5% do subtotal), nunca o valor da coluna orders.ship_charge.
 * Origem: d4_orders.4gl:326-384 (invoice), d4_orders.4gl:387-477 (r_invoice)
 */
public record InvoiceDTO(
        Integer orderNum,
        LocalDate orderDate,
        CustomerDTO customer,
        String poNum,
        String backlog,
        String shipInstruct,
        LocalDate shipDate,
        BigDecimal shipWeight,
        List<InvoiceLineDTO> items,
        BigDecimal subtotal,
        BigDecimal shippingCharge,
        BigDecimal salesTax,
        BigDecimal total
) {
}
