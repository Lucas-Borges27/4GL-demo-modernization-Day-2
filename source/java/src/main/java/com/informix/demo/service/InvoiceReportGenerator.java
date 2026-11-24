package com.informix.demo.service;

import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.InvoiceDTO;
import com.informix.demo.dto.InvoiceLineDTO;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

import static com.informix.demo.service.ReportFormatter.*;

/**
 * Gerador do layout textual da fatura, reproduzindo o REPORT r_invoice.
 * Regra RN-19: Subtotal, Frete (3,5%), Imposto (6,5%) e Total.
 * Origem: d4_orders.4gl:387-477 (r_invoice)
 */
@Component
public class InvoiceReportGenerator {

    /**
     * Gera a página única da fatura.
     * No 4GL, TOP MARGIN 1 e SKIP 1 LINE produzem duas linhas em branco antes do cabeçalho
     * (d4_orders.4gl:414,421).
     */
    public List<String> pages(InvoiceDTO invoice) {
        CustomerDTO c = invoice.customer();
        List<String> lines = new ArrayList<>();

        lines.add("");
        lines.add("");
        // d4_orders.4gl:422-425
        lines.add(spaces(10) + "   W E S T   C O A S T   W H O L E S A L E R S ,   I N C .");
        lines.add(spaces(30) + " 1400 Hanbonon Drive");
        lines.add(spaces(30) + "Menlo Park, CA  94025");
        lines.add("");

        // d4_orders.4gl:427-438: dados do cliente à esquerda e do pedido à direita (coluna 56)
        StringBuilder billTo = new StringBuilder("Bill To:");
        column(billTo, 10);
        billTo.append(clip(c.fname())).append(' ').append(clip(c.lname()));
        column(billTo, 56);
        billTo.append("Invoice No.        ").append(zeroPad(invoice.orderNum(), 5));
        lines.add(billTo.toString());
        lines.add(atColumns(10, clip(c.company()), 0, null));
        lines.add(atColumns(10, clip(c.address1()), 56, "Invoice Date: " + dbDate(invoice.orderDate())));
        lines.add(atColumns(10, clip(c.address2()), 56, "Customer No.       " + intPad(c.customerNum(), 5)));
        lines.add(atColumns(10, clip(c.city()) + ", " + clip(c.state()) + "   " + clip(c.zipcode()),
                56, "PO No. " + clip(invoice.poNum())));
        lines.add(atColumns(10, clip(c.phone()), 56, "Backlog Status: " + clip(invoice.backlog())));
        lines.add("");

        // d4_orders.4gl:440-442
        lines.add(atColumns(10, "Shipping Instructions: " + clip(invoice.shipInstruct()), 0, null));
        lines.add(atColumns(10, "Ship Date: " + padRight(longDate(invoice.shipDate()), 17)
                + "   Weight: " + decimal(invoice.shipWeight(), 9), 0, null));
        lines.add("");

        // d4_orders.4gl:444-450: cabeçalho das colunas de itens
        String rule = "----------------------------------------" + "---------------------------------------";
        lines.add(rule);
        lines.add("   Stock                              Unit        " + "                       Item ");
        lines.add(" #  Num Man    Description      Qty   Cost   Unit " + " Unit Description      Total");
        lines.add("");

        // d4_orders.4gl:453-459: uma linha por item
        for (InvoiceLineDTO item : invoice.items()) {
            lines.add(intPad(item.itemNum(), 2) + "  "
                    + zeroPad(item.stockNum(), 2) + "  " + padRight(clip(item.manuCode()), 3)
                    + "  " + padRight(clip(item.description()), 15) + "  " + intPad(item.quantity(), 4) + "  "
                    + dollar(item.unitPrice(), 7) + "  " + padRight(clip(item.unit()), 4) + "  "
                    + padRight(clip(item.unitDescr()), 15) + "  "
                    + dollar(item.totalPrice(), 11));
        }

        // d4_orders.4gl:461-473: totais. O frete impresso é o CALCULADO (3,5%), nunca orders.ship_charge.
        lines.add("");
        lines.add(rule);
        lines.add(atColumns(50, "        Sub-total: " + dollar(invoice.subtotal(), 11), 0, null));
        lines.add(atColumns(45, "Shipping Charge (3.5%): " + dollar(invoice.shippingCharge(), 11), 0, null));
        lines.add(atColumns(50, " Sales Tax (6.5%): " + dollar(invoice.salesTax(), 11), 0, null));
        lines.add(atColumns(50, "                   -----------", 0, null));
        lines.add(atColumns(50, "            Total: " + dollar(invoice.total(), 11), 0, null));

        return List.of(joinLines(lines));
    }
}
