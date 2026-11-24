package com.informix.demo.web;

import com.informix.demo.dto.CreateStockItemDTO;
import com.informix.demo.dto.ManufacturerDTO;
import com.informix.demo.dto.StockItemDTO;
import com.informix.demo.dto.UpdateStockItemDTO;
import com.informix.demo.service.StockService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST para manutenção do catálogo de estoque.
 * Origem: d4_stock.4gl (add_stock, query_stock, update_stock, delete_stock), d4_main.4gl:104-120
 */
@RestController
@RequestMapping("/api/v1/stock")
@Tag(name = "Stock", description = "Endpoints de manutenção do catálogo de estoque (Módulo Stock)")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping
    @Operation(summary = "Consultar catálogo de estoque (Find-stock)", description = "Retorna os itens de estoque com seus fabricantes, ordenados por stock_num. Filtros opcionais: stockNum, manuCode, description.")
    public ResponseEntity<List<StockItemDTO>> search(
            @RequestParam(required = false) Integer stockNum,
            @RequestParam(required = false) String manuCode,
            @RequestParam(required = false) String description
    ) {
        return ResponseEntity.ok(stockService.search(stockNum, manuCode, description));
    }

    @GetMapping("/manufacturers")
    @Operation(summary = "Listar fabricantes", description = "Retorna os fabricantes da tabela manufact para seleção na inclusão de itens.")
    public ResponseEntity<List<ManufacturerDTO>> findManufacturers() {
        return ResponseEntity.ok(stockService.findManufacturers());
    }

    @GetMapping("/{stockNum}/{manuCode}")
    @Operation(summary = "Obter item de estoque por número e fabricante", description = "Equivalente ao get_item do 4GL para preenchimento de preço e descrição no pedido.")
    public ResponseEntity<StockItemDTO> getByStockNumAndManuCode(
            @PathVariable Integer stockNum,
            @PathVariable String manuCode
    ) {
        return ResponseEntity.ok(stockService.findDTOByStockNumAndManuCode(stockNum, manuCode));
    }

    @PostMapping
    @Operation(summary = "Incluir item de estoque (Add-stock)", description = "Valida o fabricante na tabela manufact e a unicidade de (stock_num + manu_code).")
    public ResponseEntity<StockItemDTO> create(@Valid @RequestBody CreateStockItemDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(stockService.create(dto));
    }

    @PutMapping("/{stockNum}/{manuCode}")
    @Operation(summary = "Alterar item de estoque (Update-stock)", description = "Altera descrição, preço e unidade. A chave (stock_num + manu_code) não é alterável.")
    public ResponseEntity<StockItemDTO> update(
            @PathVariable Integer stockNum,
            @PathVariable String manuCode,
            @Valid @RequestBody UpdateStockItemDTO dto
    ) {
        return ResponseEntity.ok(stockService.update(stockNum, manuCode, dto));
    }

    @DeleteMapping("/{stockNum}/{manuCode}")
    @Operation(summary = "Excluir item de estoque (Delete-stock)", description = "Bloqueia a exclusão se o item estiver em algum pedido.")
    public ResponseEntity<Void> delete(@PathVariable Integer stockNum, @PathVariable String manuCode) {
        stockService.delete(stockNum, manuCode);
        return ResponseEntity.noContent().build();
    }
}
