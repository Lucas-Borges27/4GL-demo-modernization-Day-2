package com.informix.demo.dto;

/**
 * Arquivo gerado por um relatório (texto .out ou PDF) pronto para visualização ou download.
 * Origem: d4_report.4gl:67-74 (START REPORT ... TO file_name), d4_orders.4gl:138,365-367
 */
public record ReportFile(
        String filename,
        String contentType,
        byte[] content
) {
}
