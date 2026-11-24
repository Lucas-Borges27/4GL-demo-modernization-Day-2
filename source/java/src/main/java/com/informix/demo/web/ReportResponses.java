package com.informix.demo.web;

import com.informix.demo.dto.ReportFile;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Monta a resposta HTTP de arquivos de relatório.
 * Visualizar abre o arquivo no navegador (inline); baixar força o download (attachment).
 * Substitui as opções tela ("s") e arquivo ("f") do 4GL.
 * Origem: d4_report.4gl:66-81 (CASE print_option), d4_orders.4gl:364-375
 */
final class ReportResponses {

    private ReportResponses() {
    }

    static ResponseEntity<byte[]> file(ReportFile file, boolean download) {
        ContentDisposition disposition = (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(file.filename())
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.parseMediaType(file.contentType()))
                .body(file.content());
    }
}
