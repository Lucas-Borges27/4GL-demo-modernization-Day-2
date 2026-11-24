package com.informix.demo.service;

import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.LabelDTO;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

import static com.informix.demo.service.ReportFormatter.*;

/**
 * Gerador de etiquetas postais, reproduzindo o REPORT labels_report.
 * Regra RN-22: cada etiqueta ocupa 6 linhas (PAGE LENGTH 6) e a linha address2 é omitida quando nula.
 * Origem: d4_report.4gl:105-126 (labels_report)
 */
@Component
public class LabelsReportGenerator {

    /** Altura da etiqueta em linhas. Origem: d4_report.4gl:111 (PAGE LENGTH 6) */
    public static final int LABEL_HEIGHT = 6;

    /** Etiquetas por página no PDF e na visualização em texto (48 linhas). */
    private static final int LABELS_PER_PAGE = 8;

    /**
     * Monta as linhas da etiqueta de um cliente, completadas com brancos até 6 linhas.
     * No legado, address2 só é impresso quando NOT NULL; aqui, vazio também é tratado como nulo,
     * pois o Informix grava texto vazio como nulo e a API Java pode gravar um valor em branco.
     */
    public LabelDTO toLabel(CustomerDTO c) {
        List<String> lines = new ArrayList<>();
        lines.add(clip(c.fname()) + " " + clip(c.lname()));          // d4_report.4gl:116
        lines.add(clip(c.company()));                                // d4_report.4gl:117
        lines.add(clip(c.address1()));                               // d4_report.4gl:118
        if (!clip(c.address2()).isEmpty()) {                         // d4_report.4gl:119-121
            lines.add(clip(c.address2()));
        }
        lines.add(clip(c.city()) + ", " + clip(c.state()) + "  " + clip(c.zipcode())); // d4_report.4gl:122
        while (lines.size() < LABEL_HEIGHT) {
            lines.add("");
        }
        return new LabelDTO(c.customerNum(), List.copyOf(lines));
    }

    /** Agrupa as etiquetas em páginas de texto (cada etiqueta com 6 linhas). */
    public List<String> pages(List<LabelDTO> labels) {
        List<String> pages = new ArrayList<>();
        for (int start = 0; start < labels.size(); start += LABELS_PER_PAGE) {
            List<String> lines = new ArrayList<>();
            for (LabelDTO label : labels.subList(start, Math.min(start + LABELS_PER_PAGE, labels.size()))) {
                lines.addAll(label.lines());
            }
            pages.add(joinLines(lines));
        }
        return pages;
    }
}
