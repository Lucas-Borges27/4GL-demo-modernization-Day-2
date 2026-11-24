package com.informix.demo.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Grupo de um cliente no relatório de contas a receber, com o total do cliente.
 * Origem: d4_report.4gl:224-235 (BEFORE/AFTER GROUP OF r.customer_num)
 */
public record ArCustomerDTO(
        Integer customerNum,
        String fname,
        String lname,
        String company,
        List<ArOrderDTO> orders,
        BigDecimal total
) {
}
