package com.informix.demo.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Relatório de contas a receber: apenas pedidos não pagos (paid_date IS NULL), agrupados por cliente.
 * {@code reportDate} é a data de emissão (TODAY do cabeçalho do 4GL).
 * Origem: d4_report.4gl:129-241 (print_ar, ar_report)
 */
public record ArReportDTO(
        LocalDate reportDate,
        List<ArCustomerDTO> customers
) {
}
