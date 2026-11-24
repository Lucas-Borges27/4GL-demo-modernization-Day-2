package com.informix.demo.web;

import com.informix.demo.dto.LabelFilterDTO;
import com.informix.demo.dto.ReportFormat;
import com.informix.demo.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller REST dos relatórios comerciais.
 * Origem: d4_report.4gl (reports, print_labels, print_ar, print_backlog, print_stock)
 */
@RestController
@RequestMapping("/api/v1/reports")
@Tag(name = "Reports", description = "Endpoints de relatórios (Módulo Reports)")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/labels")
    @Operation(summary = "Etiquetas postais de clientes",
            description = "Equivalente ao Labels / print_labels do 4GL. Os clientes são selecionados por exemplo em qualquer "
                    + "campo (sem filtro, todos) e ordenados por zipcode. Cada etiqueta tem 6 linhas e a linha address2 é "
                    + "omitida quando nula. format=json (padrão) para visualizar; format=txt gera labels.out; "
                    + "format=pdf gera PDF. download=true força o download.")
    public ResponseEntity<?> labels(
            @RequestParam(required = false) Integer customerNum,
            @RequestParam(required = false) String fname,
            @RequestParam(required = false) String lname,
            @RequestParam(required = false) String company,
            @RequestParam(required = false) String address1,
            @RequestParam(required = false) String address2,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String zipcode,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String format,
            @RequestParam(defaultValue = "false") boolean download) {
        LabelFilterDTO filter = new LabelFilterDTO(customerNum, fname, lname, company, address1, address2,
                city, state, zipcode, phone);
        ReportFormat reportFormat = ReportFormat.from(format);
        if (reportFormat == ReportFormat.JSON) {
            return ResponseEntity.ok(reportService.labels(filter));
        }
        return ReportResponses.file(reportService.labelsFile(filter, reportFormat), download);
    }

    @GetMapping("/accounts-receivable")
    @Operation(summary = "Contas a receber",
            description = "Equivalente ao Accounts-receivable / print_ar do 4GL. Lista apenas pedidos não pagos "
                    + "(paid_date IS NULL), agrupados por cliente e pedido, com total por cliente. "
                    + "format=json (padrão) para visualizar; format=txt gera ar.out; format=pdf gera PDF. "
                    + "download=true força o download.")
    public ResponseEntity<?> accountsReceivable(@RequestParam(required = false) String format,
                                                @RequestParam(defaultValue = "false") boolean download) {
        ReportFormat reportFormat = ReportFormat.from(format);
        if (reportFormat == ReportFormat.JSON) {
            return ResponseEntity.ok(reportService.accountsReceivable());
        }
        return ReportResponses.file(reportService.accountsReceivableFile(reportFormat), download);
    }

    @GetMapping("/backlog")
    @Operation(summary = "Backlog (Não implementado)", description = "Opção stub do 4GL (print_backlog). Retorna 501 Not Implemented.")
    public ResponseEntity<Void> backlogStub() {
        reportService.backlogStub();
        return ResponseEntity.status(501).build();
    }

    @GetMapping("/stock-list")
    @Operation(summary = "Stock-list (Não implementado)", description = "Opção stub do 4GL (print_stock). Retorna 501 Not Implemented.")
    public ResponseEntity<Void> stockListStub() {
        reportService.stockListStub();
        return ResponseEntity.status(501).build();
    }
}
