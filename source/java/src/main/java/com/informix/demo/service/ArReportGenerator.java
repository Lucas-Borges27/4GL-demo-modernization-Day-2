package com.informix.demo.service;

import com.informix.demo.dto.ArCustomerDTO;
import com.informix.demo.dto.ArOrderDTO;
import com.informix.demo.dto.ArReportDTO;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

import static com.informix.demo.service.ReportFormatter.*;

/**
 * Gerador do layout textual do relatório de contas a receber, reproduzindo o REPORT ar_report.
 * Regra RN-23: cada cliente inicia uma nova página (SKIP TO TOP OF PAGE) com cabeçalho institucional,
 * uma linha por pedido e o total do cliente.
 * Origem: d4_report.4gl:192-241 (ar_report)
 */
@Component
public class ArReportGenerator {

    /** Gera uma página por cliente. */
    public List<String> pages(ArReportDTO report) {
        List<String> pages = new ArrayList<>();
        for (ArCustomerDTO customer : report.customers()) {
            List<String> lines = new ArrayList<>();

            // PAGE HEADER: d4_report.4gl:212-222
            lines.add(spaces(15) + "West Coast Wholesalers, Inc.");
            lines.add(spaces(6) + "Statement of ACCOUNTS RECEIVABLE - " + todayDate(report.reportDate()));
            lines.add("");
            String nameText = clip(customer.fname()) + " " + clip(customer.lname()) + "/" + clip(customer.company());
            lines.add(spaces(29 - nameText.length() / 2) + nameText);
            lines.add("");
            lines.add(" Order Date   Order Number    Ship Date            Amount");
            lines.add("----------------------------------------------------------");

            // AFTER GROUP OF r.order_num: d4_report.4gl:227-231
            for (ArOrderDTO order : customer.orders()) {
                lines.add(" " + padRight(dbDate(order.orderDate()), 10) + spaces(7)
                        + intPad(order.orderNum(), 4) + spaces(8)
                        + padRight(dbDate(order.shipDate()), 10) + "  "
                        + dollarWithCommas(order.amount(), 15));
            }

            // AFTER GROUP OF r.customer_num: d4_report.4gl:233-235
            lines.add(spaces(42) + "----------------");
            lines.add(spaces(42) + dollarWithCommas(customer.total(), 15));

            pages.add(joinLines(lines));
        }
        return pages;
    }
}
