package com.informix.demo.web;

import com.informix.demo.dto.ReportFormat;
import com.informix.demo.service.InvoiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller REST da fatura comercial de um pedido.
 * Origem: d4_orders.4gl (invoice, r_invoice)
 */
@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Invoice", description = "Fatura comercial do pedido (Módulo Orders - invoice)")
public class InvoiceController {

    private final InvoiceService invoiceService;

    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    @GetMapping("/{id}/invoice")
    @Operation(summary = "Emitir fatura do pedido",
            description = "Equivalente ao invoice/r_invoice do 4GL: subtotal, frete de 3,5%, imposto de 6,5% (ambos sobre o "
                    + "subtotal) e total. O frete é calculado e não vem da coluna orders.ship_charge. "
                    + "format=json (padrão) para visualizar; format=txt gera inv<num>.out; format=pdf gera PDF. "
                    + "download=true força o download.")
    public ResponseEntity<?> invoice(@PathVariable Integer id,
                                     @RequestParam(required = false) String format,
                                     @RequestParam(defaultValue = "false") boolean download) {
        ReportFormat reportFormat = ReportFormat.from(format);
        if (reportFormat == ReportFormat.JSON) {
            return ResponseEntity.ok(invoiceService.findByOrder(id));
        }
        return ReportResponses.file(invoiceService.file(id, reportFormat), download);
    }
}
