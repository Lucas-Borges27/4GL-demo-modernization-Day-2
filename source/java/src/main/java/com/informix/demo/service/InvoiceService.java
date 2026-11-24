package com.informix.demo.service;

import com.informix.demo.domain.Customer;
import com.informix.demo.domain.Order;
import com.informix.demo.domain.OrderItem;
import com.informix.demo.domain.StockItem;
import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.InvoiceDTO;
import com.informix.demo.dto.InvoiceLineDTO;
import com.informix.demo.dto.ReportFile;
import com.informix.demo.dto.ReportFormat;
import com.informix.demo.exception.ResourceNotFoundException;
import com.informix.demo.repository.OrderItemRepository;
import com.informix.demo.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Serviço de emissão da fatura comercial de um pedido.
 * Regra RN-18: a fatura fica disponível logo após a gravação do pedido e na consulta de pedidos.
 * Regra RN-19: Subtotal, Frete (3,5%), Imposto (6,5%) e Total.
 * Origem: d4_orders.4gl:326-384 (invoice), d4_orders.4gl:387-477 (r_invoice)
 */
@Service
@Transactional(readOnly = true)
public class InvoiceService {

    /**
     * Frete da fatura: 3,5% do subtotal.
     * Origem: d4_orders.4gl:467 (LET x.ship_charge = 0.035 * calc_total)
     */
    public static final BigDecimal SHIPPING_CHARGE_RATE = new BigDecimal("0.035");

    /**
     * Imposto sobre vendas da fatura: 6,5% do subtotal.
     * Origem: d4_orders.4gl:466 (LET sales_tax = 0.065 * calc_total)
     */
    public static final BigDecimal SALES_TAX_RATE = new BigDecimal("0.065");

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CustomerService customerService;
    private final StockService stockService;
    private final InvoiceReportGenerator invoiceReportGenerator;
    private final ReportFileRenderer fileRenderer;

    public InvoiceService(OrderRepository orderRepository,
                          OrderItemRepository orderItemRepository,
                          CustomerService customerService,
                          StockService stockService,
                          InvoiceReportGenerator invoiceReportGenerator,
                          ReportFileRenderer fileRenderer) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.customerService = customerService;
        this.stockService = stockService;
        this.invoiceReportGenerator = invoiceReportGenerator;
        this.fileRenderer = fileRenderer;
    }

    /**
     * Monta a fatura de um pedido, com itens e totais.
     * <p>
     * Decisão de modernização (plano, seção 6): o frete é SEMPRE calculado como 3,5% do subtotal, como no
     * r_invoice. O valor da coluna orders.ship_charge é ignorado na fatura. O INSERT do pedido deixa essa coluna
     * nula, como no 4GL, e este serviço nunca a lê nem a grava.
     * Débito técnico registrado: a coluna orders.ship_charge permanece sem uso no banco.
     */
    public InvoiceDTO findByOrder(Integer orderNum) {
        if (orderNum == null) {
            throw new ResourceNotFoundException("Order number cannot be null");
        }
        Order order = orderRepository.findById(orderNum)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with number: " + orderNum));
        Customer customer = customerService.findEntityById(order.getCustomerNum());

        // Cursor invoice_data: itens do pedido ORDER BY item_num (d4_orders.4gl:350-363)
        List<OrderItem> items = orderItemRepository.findByIdOrderNumOrderByIdItemNumAsc(orderNum);
        if (items.isEmpty()) {
            // O join com items do cursor não devolve linhas e o 4GL não emite fatura sem itens.
            throw new ResourceNotFoundException("Order " + orderNum + " has no items to invoice");
        }

        // r_invoice: BEFORE GROUP começa calc_total em zero e ON EVERY ROW soma total_price
        BigDecimal subtotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        List<InvoiceLineDTO> lines = new java.util.ArrayList<>();
        for (OrderItem item : items) {
            StockItem stock = stockService.findByStockNumAndManuCode(item.getStockNum(), item.getManuCode());
            BigDecimal totalPrice = item.getTotalPrice() != null ? item.getTotalPrice() : BigDecimal.ZERO;
            subtotal = subtotal.add(totalPrice);
            lines.add(new InvoiceLineDTO(
                    item.getId().getItemNum(),
                    item.getStockNum(),
                    item.getManuCode() != null ? item.getManuCode().trim() : null,
                    stock.getDescription() != null ? stock.getDescription().trim() : null,
                    item.getQuantity(),
                    stock.getUnitPrice(),
                    stock.getUnit() != null ? stock.getUnit().trim() : null,
                    stock.getUnitDescr() != null ? stock.getUnitDescr().trim() : null,
                    totalPrice
            ));
        }

        // d4_orders.4gl:466-472. MONEY(8,2) arredonda ao gravar a multiplicação.
        BigDecimal salesTax = subtotal.multiply(SALES_TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal shippingCharge = subtotal.multiply(SHIPPING_CHARGE_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = subtotal.add(shippingCharge).add(salesTax);

        return new InvoiceDTO(
                order.getOrderNum(),
                order.getOrderDate(),
                CustomerDTO.fromEntity(customer),
                order.getPoNum() != null ? order.getPoNum().trim() : null,
                order.getBacklog() != null ? order.getBacklog().trim() : null,
                order.getShipInstruct() != null ? order.getShipInstruct().trim() : null,
                order.getShipDate(),
                order.getShipWeight(),
                lines,
                subtotal,
                shippingCharge,
                salesTax,
                total
        );
    }

    /**
     * Gera a fatura em arquivo texto (inv&lt;num&gt;.out) ou PDF.
     * Origem: d4_orders.4gl:138 (LET file_name = "inv", order_num USING "<<<<&", ".out")
     */
    public ReportFile file(Integer orderNum, ReportFormat format) {
        InvoiceDTO invoice = findByOrder(orderNum);
        return fileRenderer.file("inv" + orderNum, format, invoiceReportGenerator.pages(invoice),
                "\f", "Invoice " + orderNum);
    }
}
