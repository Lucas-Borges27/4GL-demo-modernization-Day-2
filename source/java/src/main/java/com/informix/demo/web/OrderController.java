package com.informix.demo.web;

import com.informix.demo.dto.CreateOrderDTO;
import com.informix.demo.dto.OrderDTO;
import com.informix.demo.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST para entrada e consulta de pedidos.
 * Origem: d4_orders.4gl (orders, add_order, get_order, update_order, delete_order)
 */
@RestController
@RequestMapping("/api/v1/orders")
@Tag(name = "Orders", description = "Endpoints de pedidos (Módulo Orders)")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @Operation(summary = "Criar novo pedido", description = "Equivalente ao Add-order do 4GL. Grava cabeçalho e itens em transação atômica.")
    public ResponseEntity<OrderDTO> createOrder(@Valid @RequestBody CreateOrderDTO dto) {
        OrderDTO created = orderService.createOrder(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter pedido por número (ID)", description = "Retorna o pedido completo com seus itens associados.")
    public ResponseEntity<OrderDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(orderService.findById(id));
    }

    @GetMapping
    @Operation(summary = "Consultar pedidos por cliente", description = "Equivalente ao Find-order / get_order do 4GL.")
    public ResponseEntity<List<OrderDTO>> getByCustomer(@RequestParam Integer customerId) {
        return ResponseEntity.ok(orderService.findByCustomer(customerId));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Alterar pedido (Não implementado)", description = "Opção stub do 4GL (Update-order). Retorna 501 Not Implemented.")
    public ResponseEntity<Void> updateOrderStub(@PathVariable Integer id) {
        orderService.updateOrderStub(id);
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).build();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir pedido (Não implementado)", description = "Opção stub do 4GL (Delete-order). Retorna 501 Not Implemented.")
    public ResponseEntity<Void> deleteOrderStub(@PathVariable Integer id) {
        orderService.deleteOrderStub(id);
        return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED).build();
    }
}
