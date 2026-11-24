package com.informix.demo.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * Utilitários de formatação colunada que reproduzem as máscaras USING e COLUMN do 4GL.
 * Origem: d4_orders.4gl:387-477 (r_invoice), d4_report.4gl:105-126 (labels_report), d4_report.4gl:192-241 (ar_report)
 */
final class ReportFormatter {

    /** DATE impresso sem USING: formato padrão DBDATE (mm/dd/yyyy). Origem: d4_orders.4gl:431, d4_report.4gl:229 */
    private static final DateTimeFormatter DBDATE = DateTimeFormatter.ofPattern("MM/dd/yyyy", Locale.US);
    /** USING "ddd. mmm dd, yyyy". Origem: d4_orders.4gl:441 */
    private static final DateTimeFormatter LONG_DATE = DateTimeFormatter.ofPattern("EEE. MMM dd, yyyy", Locale.US);
    /** USING "mmm dd, yyyy". Origem: d4_report.4gl:215 */
    private static final DateTimeFormatter TODAY_DATE = DateTimeFormatter.ofPattern("MMM dd, yyyy", Locale.US);

    private ReportFormatter() {
    }

    /** Equivale a CLIPPED: remove espaços finais; nulo vira vazio (campo NULL imprime em branco). */
    static String clip(String value) {
        return value == null ? "" : value.stripTrailing();
    }

    static String spaces(int count) {
        return " ".repeat(Math.max(0, count));
    }

    static String padRight(String value, int width) {
        String text = value == null ? "" : value;
        return text.length() >= width ? text : text + spaces(width - text.length());
    }

    static String padLeft(String value, int width) {
        String text = value == null ? "" : value;
        return text.length() >= width ? text : spaces(width - text.length()) + text;
    }

    /** Equivale a USING "&&&&&": zeros à esquerda. */
    static String zeroPad(Integer value, int width) {
        if (value == null) {
            return spaces(width);
        }
        return String.format(Locale.US, "%0" + width + "d", value);
    }

    /** Equivale a USING "###&": alinhado à direita, preenchido com brancos. */
    static String intPad(Integer value, int width) {
        return padLeft(value == null ? "" : String.valueOf(value), width);
    }

    /** Equivale a USING "$$$$$$$&.&&": cifrão flutuante, duas casas decimais, alinhado à direita. */
    static String dollar(BigDecimal value, int width) {
        if (value == null) {
            return spaces(width);
        }
        return padLeft("$" + value.setScale(2, RoundingMode.HALF_UP).toPlainString(), width);
    }

    /** Equivale a USING "$$$$,$$$,$$$.&&": cifrão flutuante com separador de milhar. */
    static String dollarWithCommas(BigDecimal value, int width) {
        if (value == null) {
            return spaces(width);
        }
        return padLeft("$" + String.format(Locale.US, "%,.2f", value.setScale(2, RoundingMode.HALF_UP)), width);
    }

    /** Equivale a USING "#####&.&&". */
    static String decimal(BigDecimal value, int width) {
        if (value == null) {
            return spaces(width);
        }
        return padLeft(value.setScale(2, RoundingMode.HALF_UP).toPlainString(), width);
    }

    static String dbDate(LocalDate date) {
        return date == null ? "" : date.format(DBDATE);
    }

    static String longDate(LocalDate date) {
        return date == null ? "" : date.format(LONG_DATE);
    }

    static String todayDate(LocalDate date) {
        return date == null ? "" : date.format(TODAY_DATE);
    }

    /** Equivale a COLUMN n (posição 1-based): completa com brancos até a coluna. */
    static void column(StringBuilder line, int column) {
        while (line.length() < column - 1) {
            line.append(' ');
        }
    }

    /** Monta uma linha com textos posicionados em colunas, como PRINT COLUMN n, texto. */
    static String atColumns(int column1, String text1, int column2, String text2) {
        StringBuilder line = new StringBuilder();
        column(line, column1);
        line.append(text1);
        if (text2 != null) {
            column(line, column2);
            line.append(text2);
        }
        return line.toString();
    }

    /** Une as linhas de uma página removendo brancos finais. */
    static String joinLines(List<String> lines) {
        return String.join("\n", lines.stream().map(String::stripTrailing).toList());
    }
}
