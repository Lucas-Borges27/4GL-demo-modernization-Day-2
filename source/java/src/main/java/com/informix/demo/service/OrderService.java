package com.informix.demo.service;

import com.informix.demo.domain.Customer;
import com.informix.demo.domain.Order;
import com.informix.demo.domain.OrderItem;
import com.informix.demo.domain.OrderItemId;
import com.informix.demo.domain.StockItem;
import com.informix.demo.dto.CreateOrderDTO;
import com.informix.demo.dto.CreateOrderItemDTO;
import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.OrderDTO;
import com.informix.demo.dto.OrderItemDTO;
import com.informix.demo.exception.BusinessRuleException;
import com.informix.demo.exception.NotImplementedException;
import com.informix.demo.exception.ResourceNotFoundException;
import com.informix.demo.repository.OrderItemRepository;
import com.informix.demo.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Serviço de entrada e consulta de pedidos.
 * Origem: d4_orders.4gl (orders, add_order, get_order, insert_items, renum_items, item_total, order_total)
 */
@Service
@Transactional
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final CustomerService customerService;
    private final StockService stockService;
    private final OrderCalculationService calculationService;

    public OrderService(OrderRepository orderRepository,
                        OrderItemRepository orderItemRepository,
                        CustomerService customerService,
                        StockService stockService,
                        OrderCalculationService calculationService) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.customerService = customerService;
        this.stockService = stockService;
        this.calculationService = calculationService;
    }

    /**
     * Criação de um novo pedido com gravação transacional atômica de cabeçalho e itens.
     * Regra RN-09: Pedido exige cliente (d4_orders.4gl:32-51).
     * Regra RN-10: Preço do item vem do estoque (d4_orders.4gl:303-324).
     * Regra RN-11: Linha de item exige código, fabricante e quantidade válidos (d4_orders.4gl:95-102) - Máximo 10 itens.
     * Regra RN-12: Total do item = quantidade * unit_price (d4_orders.4gl:172-180).
     * Regra RN-14: Numeração sequencial dos itens (d4_orders.4gl:183-198).
     * Regra RN-15: Número do pedido gerado pelo banco via SERIAL(1001) (d4_orders.4gl:128, mkstore4.4gl:103).
     * Regra RN-16: Pedido e itens gravados juntos (d4_orders.4gl:117-136 BEGIN WORK / COMMIT WORK).
     * Regra RN-17: Itens com quantidade != 0 são gravados (d4_orders.4gl:204).
     * Origem: d4_orders.4gl:27-141 (add_order)
     */
    public OrderDTO createOrder(CreateOrderDTO dto) {
        if (dto.items() == null || dto.items().isEmpty()) {
            throw new BusinessRuleException("An order must have at least one item.", "EMPTY_ORDER_ITEMS");
        }
        if (dto.items().size() > 10) {
            throw new BusinessRuleException(
                    "An order cannot contain more than 10 items (business limit).",
                    "ORDER_ITEMS_LIMIT_EXCEEDED"
            );
        }

        // RN-09: Valida se o cliente existe
        Customer customer = customerService.findEntityById(dto.customerNum());

        // 1. Grava o cabeçalho do pedido (INSERT INTO orders ...)
        Order order = new Order();
        order.setCustomerNum(customer.getCustomerNum());
        order.setOrderDate(dto.effectiveOrderDate());
        order.setPoNum(dto.poNum() != null ? dto.poNum().trim() : null);
        order.setShipInstruct(dto.shipInstruct() != null ? dto.shipInstruct().trim() : null);
        order.setBacklog("n"); // Default legado
        // Débito técnico: ship_charge permanece nulo, como no INSERT INTO orders do 4GL.
        // O relatório de fatura (r_invoice, d4_orders.4gl:467) calcula o frete como 3,5% do subtotal
        // e ignora esta coluna.

        // Salva para obter o order_num gerado pelo SERIAL(1001)
        Order savedOrder = orderRepository.save(order);

        // 2. Grava os itens com cálculo de preços e renumeração sequencial
        List<OrderItem> savedItems = new ArrayList<>();
        List<OrderItemDTO> itemDTOList = new ArrayList<>();
        List<BigDecimal> itemTotals = new ArrayList<>();

        int itemSequence = 1;
        for (CreateOrderItemDTO itemInput : dto.items()) {
            // RN-17: itens com quantidade != 0 são gravados
            if (itemInput.quantity() == null || itemInput.quantity() <= 0) {
                continue;
            }

            String manuCode = itemInput.normalizedManuCode();
            // RN-10: busca dados do estoque
            StockItem stockItem = stockService.findByStockNumAndManuCode(itemInput.stockNum(), manuCode);

            // RN-12: calcula total do item
            BigDecimal itemTotal = calculationService.calculateItemTotal(itemInput.quantity(), stockItem.getUnitPrice());
            itemTotals.add(itemTotal);

            // RN-14: numeração sequencial de 1..N
            OrderItemId itemId = new OrderItemId(savedOrder.getOrderNum(), itemSequence);
            OrderItem orderItem = new OrderItem(
                    itemId,
                    stockItem.getId().getStockNum(),
                    stockItem.getId().getManuCode().trim(),
                    itemInput.quantity(),
                    itemTotal
            );

            OrderItem savedItem = orderItemRepository.save(orderItem);
            savedItems.add(savedItem);

            itemDTOList.add(OrderItemDTO.fromEntity(
                    savedItem,
                    stockItem.getDescription() != null ? stockItem.getDescription().trim() : "",
                    stockItem.getUnitPrice()
            ));

            itemSequence++;
        }

        if (savedItems.isEmpty()) {
            throw new BusinessRuleException("No valid items to save in this order.", "NO_VALID_ITEMS");
        }

        BigDecimal itemsSubtotal = calculationService.calculateItemsSubtotal(itemTotals);
        BigDecimal runningTotal = calculationService.calculateRunningTotal(itemsSubtotal);

        return OrderDTO.fromEntity(
                savedOrder,
                CustomerDTO.fromEntity(customer),
                itemDTOList,
                itemsSubtotal,
                runningTotal
        );
    }

    /**
     * Consulta detalhada de pedido por ID.
     * Origem: d4_orders.4gl:234-300
     */
    @Transactional(readOnly = true)
    public OrderDTO findById(Integer orderNum) {
        if (orderNum == null) {
            throw new ResourceNotFoundException("Order number cannot be null");
        }
        Order order = orderRepository.findById(orderNum)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with number: " + orderNum));

        CustomerDTO customerDTO = customerService.findById(order.getCustomerNum());
        List<OrderItem> items = orderItemRepository.findByIdOrderNumOrderByIdItemNumAsc(orderNum);

        List<OrderItemDTO> itemDTOList = new ArrayList<>();
        List<BigDecimal> itemTotals = new ArrayList<>();

        for (OrderItem item : items) {
            StockItem stockItem = stockService.findByStockNumAndManuCode(item.getStockNum(), item.getManuCode());
            itemTotals.add(item.getTotalPrice());
            itemDTOList.add(OrderItemDTO.fromEntity(
                    item,
                    stockItem.getDescription() != null ? stockItem.getDescription().trim() : "",
                    stockItem.getUnitPrice()
            ));
        }

        BigDecimal itemsSubtotal = calculationService.calculateItemsSubtotal(itemTotals);
        BigDecimal runningTotal = calculationService.calculateRunningTotal(itemsSubtotal);

        return OrderDTO.fromEntity(order, customerDTO, itemDTOList, itemsSubtotal, runningTotal);
    }

    /**
     * Consulta pedidos de um determinado cliente com seus itens (máximo 10 itens no legado).
     * Regra RN-20: Consulta de pedidos do cliente.
     * Origem: d4_orders.4gl:234-300 (get_order)
     */
    @Transactional(readOnly = true)
    public List<OrderDTO> findByCustomer(Integer customerNum) {
        CustomerDTO customerDTO = customerService.findById(customerNum);
        List<Order> orders = orderRepository.findByCustomerNumOrderByOrderNumDesc(customerNum);

        List<OrderDTO> result = new ArrayList<>();
        for (Order order : orders) {
            List<OrderItem> items = orderItemRepository.findByIdOrderNumOrderByIdItemNumAsc(order.getOrderNum());
            List<OrderItemDTO> itemDTOList = new ArrayList<>();
            List<BigDecimal> itemTotals = new ArrayList<>();

            for (OrderItem item : items) {
                StockItem stockItem = stockService.findByStockNumAndManuCode(item.getStockNum(), item.getManuCode());
                itemTotals.add(item.getTotalPrice());
                itemDTOList.add(OrderItemDTO.fromEntity(
                        item,
                        stockItem.getDescription() != null ? stockItem.getDescription().trim() : "",
                        stockItem.getUnitPrice()
                ));
            }

            BigDecimal itemsSubtotal = calculationService.calculateItemsSubtotal(itemTotals);
            BigDecimal runningTotal = calculationService.calculateRunningTotal(itemsSubtotal);

            result.add(OrderDTO.fromEntity(order, customerDTO, itemDTOList, itemsSubtotal, runningTotal));
        }
        return result;
    }

    /**
     * Stubs de atualização e exclusão de pedidos.
     * Regra RN-25: Opções não implementadas exibem mensagem.
     * Origem: d4_orders.4gl:144-154 (update_order, delete_order)
     */
    public void updateOrderStub(Integer orderNum) {
        throw new NotImplementedException();
    }

    public void deleteOrderStub(Integer orderNum) {
        throw new NotImplementedException();
    }
}
