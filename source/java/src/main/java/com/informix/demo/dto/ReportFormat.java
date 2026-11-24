package com.informix.demo.dto;

import com.informix.demo.exception.BusinessRuleException;

import java.util.Locale;

/**
 * Formatos de saída dos relatórios e da fatura.
 * Substitui as opções de destino do 4GL (print_option "s" tela, "f" arquivo, "p" impressora):
 * JSON/TXT servem a visualização no navegador, TXT (.out) e PDF servem o download,
 * e a impressão é feita pelo navegador.
 * Origem: d4_report.4gl:244-264 (update_options), d4_orders.4gl:364-375 (invoice)
 */
public enum ReportFormat {
    JSON,
    TXT,
    PDF;

    /**
     * Converte o parâmetro "format" da requisição. Ausente ou em branco assume JSON.
     */
    public static ReportFormat from(String value) {
        if (value == null || value.isBlank()) {
            return JSON;
        }
        try {
            return ReportFormat.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException(
                    "Invalid report format: " + value + ". Use json, txt or pdf.",
                    "INVALID_REPORT_FORMAT"
            );
        }
    }
}
