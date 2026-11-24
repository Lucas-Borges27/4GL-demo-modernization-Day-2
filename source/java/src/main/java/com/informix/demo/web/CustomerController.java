package com.informix.demo.web;

import com.informix.demo.dto.CreateCustomerDTO;
import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.UpdateCustomerDTO;
import com.informix.demo.service.CustomerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST para manutenção de clientes.
 * Origem: d4_cust.4gl (customer, add_customer, query_customer, update_customer, delete_customer)
 */
@RestController
@RequestMapping("/api/v1/customers")
@Tag(name = "Customers", description = "Endpoints de manutenção de clientes (Módulo Customer)")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    @Operation(summary = "Consultar clientes com filtros dinâmicos", description = "Equivalente ao Find-cust / query_customer do 4GL, ordenado por sobrenome (lname).")
    public ResponseEntity<List<CustomerDTO>> search(
            @RequestParam(required = false) String fname,
            @RequestParam(required = false) String lname,
            @RequestParam(required = false) String company,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String zipcode,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        List<CustomerDTO> customers = customerService.search(fname, lname, company, city, state, zipcode, phone, page, size);
        return ResponseEntity.ok(customers);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obter cliente por número (ID)", description = "Retorna os dados cadastrais do cliente selecionado.")
    public ResponseEntity<CustomerDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(customerService.findById(id));
    }

    @PostMapping
    @Operation(summary = "Criar novo cliente", description = "Inclusão de cliente (One-add / Many-add). Gera customer_num sequencial e valida o estado.")
    public ResponseEntity<CustomerDTO> create(@Valid @RequestBody CreateCustomerDTO dto) {
        CustomerDTO created = customerService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Atualizar dados do cliente", description = "Equivalente ao Update-cust do 4GL.")
    public ResponseEntity<CustomerDTO> update(@PathVariable Integer id, @Valid @RequestBody UpdateCustomerDTO dto) {
        CustomerDTO updated = customerService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Excluir cliente", description = "Equivalente ao Delete-cust do 4GL. Bloqueia se o cliente possuir pedidos ativos.")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        customerService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
