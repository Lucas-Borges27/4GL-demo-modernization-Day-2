package com.informix.demo.dto;

import java.util.List;

/**
 * Etiqueta postal de um cliente, já com as linhas formatadas (altura fixa de 6 linhas).
 * Origem: d4_report.4gl:105-126 (labels_report)
 */
public record LabelDTO(
        Integer customerNum,
        List<String> lines
) {
}
