package com.informix.demo.service;

import com.informix.demo.dto.ReportFile;
import com.informix.demo.dto.ReportFormat;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Converte as páginas de texto dos relatórios em arquivo .out (texto plano) ou PDF.
 * Substitui as opções de destino arquivo (.out) e impressora do 4GL: o arquivo é baixado
 * e a impressão é feita pelo navegador.
 * Origem: d4_report.4gl:67-77 (START REPORT ... TO file_name / TO PRINTER), d4_orders.4gl:364-375
 */
@Component
public class ReportFileRenderer {

    private static final String TEXT_CONTENT_TYPE = "text/plain;charset=UTF-8";
    private static final String PDF_CONTENT_TYPE = "application/pdf";

    /**
     * Gera o arquivo no formato pedido.
     *
     * @param baseName      nome sem extensão (ex.: inv1001, labels, ar)
     * @param pages         páginas de texto já formatadas em colunas
     * @param textSeparator separador de páginas no arquivo texto (form feed nos relatórios paginados)
     */
    public ReportFile file(String baseName, ReportFormat format, List<String> pages,
                           String textSeparator, String title) {
        return switch (format) {
            case TXT -> new ReportFile(baseName + ".out", TEXT_CONTENT_TYPE,
                    text(pages, textSeparator).getBytes(StandardCharsets.UTF_8));
            case PDF -> new ReportFile(baseName + ".pdf", PDF_CONTENT_TYPE, pdf(pages, title));
            case JSON -> throw new IllegalArgumentException("JSON is not a file format");
        };
    }

    private String text(List<String> pages, String separator) {
        return pages.isEmpty() ? "" : String.join(separator, pages) + "\n";
    }

    /** PDF em fonte monoespaçada para preservar o alinhamento das colunas. */
    private byte[] pdf(List<String> pages, String title) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 36, 36);
        try {
            PdfWriter.getInstance(document, out);
            document.addTitle(title);
            document.open();

            Font font = FontFactory.getFont(FontFactory.COURIER, 10);
            boolean firstPage = true;
            for (String page : pages) {
                if (!firstPage) {
                    document.newPage();
                }
                firstPage = false;
                for (String line : page.split("\n", -1)) {
                    Paragraph paragraph = new Paragraph(line.isEmpty() ? " " : line, font);
                    paragraph.setLeading(12);
                    document.add(paragraph);
                }
            }
            if (firstPage) {
                // Documento sem páginas é inválido no PDF: relatório sem dados gera uma página em branco.
                document.add(new Paragraph(" ", font));
            }
        } catch (DocumentException e) {
            throw new IllegalStateException("Unable to generate PDF report", e);
        } finally {
            document.close();
        }
        return out.toByteArray();
    }
}
