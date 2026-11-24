package com.informix.demo.dto;

import java.math.BigDecimal;

/**
 * Linha de item da fatura.
 * Origem: d4_orders.4gl:350-363 (cursor invoice_data), d4_orders.4gl:453-459 (ON EVERY ROW de r_invoice)
 */
public record InvoiceLineDTO(
        Integer itemNum,
        Integer stockNum,
        String manuCode,
        String description,
        Integer quantity,
        BigDecimal unitPrice,
        String unit,
        String unitDescr,
        BigDecimal totalPrice
) {
}
