package com.informix.demo.service;

import com.informix.demo.domain.Customer;
import com.informix.demo.dto.ArCustomerDTO;
import com.informix.demo.dto.ArOrderDTO;
import com.informix.demo.dto.ArReportDTO;
import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.LabelDTO;
import com.informix.demo.dto.LabelFilterDTO;
import com.informix.demo.dto.ReportFile;
import com.informix.demo.dto.ReportFormat;
import com.informix.demo.exception.NotImplementedException;
import com.informix.demo.repository.CustomerRepository;
import com.informix.demo.repository.OrderRepository;
import jakarta.persistence.criteria.Path;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Serviço dos relatórios Labels e Accounts-receivable e dos stubs Backlog e Stock-list.
 * Origem: d4_report.4gl (reports, print_labels, labels_report, print_ar, ar_report, print_backlog, print_stock)
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;
    private final LabelsReportGenerator labelsGenerator;
    private final ArReportGenerator arGenerator;
    private final ReportFileRenderer fileRenderer;

    public ReportService(CustomerRepository customerRepository,
                         OrderRepository orderRepository,
                         LabelsReportGenerator labelsGenerator,
                         ArReportGenerator arGenerator,
                         ReportFileRenderer fileRenderer) {
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
        this.labelsGenerator = labelsGenerator;
        this.arGenerator = arGenerator;
        this.fileRenderer = fileRenderer;
    }

    // ------------------------------------------------------------------ Labels

    /**
     * Etiquetas dos clientes que atendem ao filtro por exemplo, ordenadas por zipcode.
     * Regra RN-22. Origem: d4_report.4gl:55-65 (CONSTRUCT + "select * from customer where ... order by zipcode")
     * Sem nenhum critério, todos os clientes são selecionados, como um CONSTRUCT em branco.
     */
    public List<LabelDTO> labels(LabelFilterDTO filter) {
        return findCustomersForLabels(filter).stream()
                .map(CustomerDTO::fromEntity)
                .map(labelsGenerator::toLabel)
                .toList();
    }

    public ReportFile labelsFile(LabelFilterDTO filter, ReportFormat format) {
        List<LabelDTO> labels = labels(filter);
        // d4_report.4gl:70: nome padrão do arquivo de etiquetas
        return fileRenderer.file("labels", format, labelsGenerator.pages(labels), "\f", "Customer labels");
    }

    private List<Customer> findCustomersForLabels(LabelFilterDTO filter) {
        Specification<Customer> spec = Specification.where(null);
        if (filter != null) {
            spec = spec
                    .and(equalsValue("customerNum", filter.customerNum()))
                    .and(containsText("fname", filter.fname()))
                    .and(containsText("lname", filter.lname()))
                    .and(containsText("company", filter.company()))
                    .and(containsText("address1", filter.address1()))
                    .and(containsText("address2", filter.address2()))
                    .and(containsText("city", filter.city()))
                    .and(upperEquals("state", filter.state()))
                    .and(containsText("zipcode", filter.zipcode()))
                    .and(containsText("phone", filter.phone()));
        }
        // ORDER BY zipcode (RN-22); customer_num desempata para manter a saída estável
        return customerRepository.findAll(spec, Sort.by("zipcode").and(Sort.by("customerNum")));
    }

    private Specification<Customer> equalsValue(String field, Integer value) {
        return (root, query, cb) -> value == null ? null : cb.equal(root.get(field), value);
    }

    /** Mesma semântica das consultas de cliente existentes: contém o texto, sem diferenciar maiúsculas. */
    private Specification<Customer> containsText(String field, String value) {
        String clean = clean(value);
        return (root, query, cb) -> {
            if (clean == null) {
                return null;
            }
            Path<String> path = root.get(field);
            return cb.like(cb.lower(path), "%" + clean.toLowerCase() + "%");
        };
    }

    private Specification<Customer> upperEquals(String field, String value) {
        String clean = clean(value);
        return (root, query, cb) -> {
            if (clean == null) {
                return null;
            }
            Path<String> path = root.get(field);
            return cb.equal(cb.upper(path), clean.toUpperCase());
        };
    }

    // ------------------------------------------------------ Accounts receivable

    /**
     * Contas a receber: apenas pedidos não pagos (paid_date IS NULL), agrupados por cliente e pedido,
     * com total por cliente.
     * Regra RN-23. Origem: d4_report.4gl:144-152 (cursor ar_list), d4_report.4gl:224-235 (grupos)
     */
    public ArReportDTO accountsReceivable() {
        List<Object[]> rows = orderRepository.findUnpaidOrderTotals();

        Map<Integer, List<ArOrderDTO>> ordersByCustomer = new LinkedHashMap<>();
        for (Object[] row : rows) {
            Integer customerNum = (Integer) row[0];
            ArOrderDTO order = new ArOrderDTO(
                    (Integer) row[1],
                    (LocalDate) row[2],
                    (LocalDate) row[3],
                    (BigDecimal) row[4]
            );
            ordersByCustomer.computeIfAbsent(customerNum, key -> new ArrayList<>()).add(order);
        }

        Map<Integer, Customer> customers = customerRepository.findAllById(ordersByCustomer.keySet()).stream()
                .collect(Collectors.toMap(Customer::getCustomerNum, Function.identity()));

        List<ArCustomerDTO> groups = new ArrayList<>();
        ordersByCustomer.forEach((customerNum, orders) -> {
            CustomerDTO customer = CustomerDTO.fromEntity(customers.get(customerNum));
            BigDecimal total = orders.stream()
                    .map(ArOrderDTO::amount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            groups.add(new ArCustomerDTO(
                    customerNum,
                    customer != null ? customer.fname() : null,
                    customer != null ? customer.lname() : null,
                    customer != null ? customer.company() : null,
                    orders,
                    total
            ));
        });

        return new ArReportDTO(LocalDate.now(), groups);
    }

    public ReportFile accountsReceivableFile(ReportFormat format) {
        // d4_report.4gl:159: nome padrão do arquivo de contas a receber
        return fileRenderer.file("ar", format, arGenerator.pages(accountsReceivable()), "\f",
                "Accounts receivable");
    }

    // -------------------------------------------------------------------- Stubs

    /** Origem: d4_report.4gl:267-269 (print_backlog). Regra RN-25. */
    public void backlogStub() {
        throw new NotImplementedException();
    }

    /** Origem: d4_report.4gl:272-274 (print_stock). Regra RN-25. */
    public void stockListStub() {
        throw new NotImplementedException();
    }

    private String clean(String value) {
        return (value != null && !value.trim().isEmpty()) ? value.trim() : null;
    }
}
