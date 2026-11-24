package com.informix.demo.service;

import com.informix.demo.domain.Manufacturer;
import com.informix.demo.domain.StockItem;
import com.informix.demo.domain.StockItemId;
import com.informix.demo.dto.CreateStockItemDTO;
import com.informix.demo.dto.ManufacturerDTO;
import com.informix.demo.dto.StockItemDTO;
import com.informix.demo.dto.UpdateStockItemDTO;
import com.informix.demo.exception.BusinessRuleException;
import com.informix.demo.exception.ResourceNotFoundException;
import com.informix.demo.repository.ManufacturerRepository;
import com.informix.demo.repository.OrderItemRepository;
import com.informix.demo.repository.StockItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Serviço de manutenção do catálogo de estoque e consulta de itens com fabricante.
 * Origem: d4_main.4gl:104-120 (get_stocks), d4_orders.4gl:303-324 (get_item),
 * d4_stock.4gl (add_stock, query_stock, update_stock, delete_stock - stubs no 4GL, implementados na modernização)
 */
@Service
@Transactional(readOnly = true)
public class StockService {

    private final StockItemRepository stockItemRepository;
    private final ManufacturerRepository manufacturerRepository;
    private final OrderItemRepository orderItemRepository;

    public StockService(StockItemRepository stockItemRepository,
                        ManufacturerRepository manufacturerRepository,
                        OrderItemRepository orderItemRepository) {
        this.stockItemRepository = stockItemRepository;
        this.manufacturerRepository = manufacturerRepository;
        this.orderItemRepository = orderItemRepository;
    }

    /**
     * Retorna o catálogo de produtos com informações de fabricante.
     * Decisão de Modernização: remoção do limite técnico de 30 itens (d4_main.4gl:115).
     * Origem: d4_main.4gl:104-120
     */
    public List<StockItemDTO> findAll() {
        return search(null, null, null);
    }

    /**
     * Consulta de itens de estoque com filtros opcionais, ordenada por stock_num.
     * Origem: d4_stock.4gl:27 (query_stock - stub no 4GL; decisão de negócio: implementar Find-stock)
     */
    public List<StockItemDTO> search(Integer stockNum, String manuCode, String description) {
        String cleanManuCode = cleanParam(manuCode);
        String cleanDescription = cleanParam(description);
        Map<String, String> manufacturers = manufacturerNames();

        return stockItemRepository.findAllByOrderByIdStockNumAsc().stream()
                .filter(item -> stockNum == null || stockNum.equals(item.getId().getStockNum()))
                .filter(item -> cleanManuCode == null
                        || trim(item.getId().getManuCode()).equalsIgnoreCase(cleanManuCode))
                .filter(item -> cleanDescription == null
                        || trim(item.getDescription()).toLowerCase().contains(cleanDescription.toLowerCase()))
                .map(item -> {
                    String manuName = manufacturers.getOrDefault(trim(item.getId().getManuCode()), "");
                    return StockItemDTO.fromEntity(item, manuName);
                })
                .toList();
    }

    /**
     * Lista os fabricantes (tabela manufact) para seleção na tela de estoque.
     * Origem: mkstore4.4gl:135, d4_main.4gl:108
     */
    public List<ManufacturerDTO> findManufacturers() {
        return manufacturerRepository.findAll().stream()
                .map(ManufacturerDTO::fromEntity)
                .sorted((a, b) -> a.manuCode().compareToIgnoreCase(b.manuCode()))
                .toList();
    }

    /**
     * Busca item de estoque e preço unitário pelo par (stock_num + manu_code).
     * Regra RN-10: Preço do item vem do estoque.
     * Origem: d4_orders.4gl:303-324 (get_item)
     */
    public StockItem findByStockNumAndManuCode(Integer stockNum, String manuCode) {
        if (stockNum == null || manuCode == null) {
            throw new ResourceNotFoundException("Stock number and Manufacturer code are required");
        }
        String normalizedManuCode = manuCode.trim().toUpperCase();
        StockItemId id = new StockItemId(stockNum, normalizedManuCode);
        return stockItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Stock item not found for stock number: " + stockNum + " and manufacturer: " + normalizedManuCode
                ));
    }

    public StockItemDTO findDTOByStockNumAndManuCode(Integer stockNum, String manuCode) {
        StockItem item = findByStockNumAndManuCode(stockNum, manuCode);
        String manuName = manufacturerRepository.findById(item.getId().getManuCode().trim())
                .map(Manufacturer::getManuName)
                .orElse("");
        return StockItemDTO.fromEntity(item, manuName);
    }

    /**
     * Inclusão de item de estoque.
     * Regra RN-26: o código do fabricante deve existir na tabela manufact e é gravado em maiúsculas.
     * Regra RN-27: o par (stock_num + manu_code) é único (índice stk_man_ix, mkstore4.4gl:170).
     * Origem: d4_stock.4gl:22 (add_stock - stub no 4GL), mkstore4.4gl:125-133
     */
    @Transactional
    public StockItemDTO create(CreateStockItemDTO dto) {
        String manuCode = dto.normalizedManuCode();
        Manufacturer manufacturer = requireManufacturer(manuCode);

        StockItemId id = new StockItemId(dto.stockNum(), manuCode);
        if (stockItemRepository.existsById(id)) {
            throw new BusinessRuleException(
                    "Stock item already exists for stock number: " + dto.stockNum() + " and manufacturer: " + manuCode,
                    "STOCK_ITEM_ALREADY_EXISTS"
            );
        }

        StockItem item = new StockItem(id, trimOrNull(dto.description()), scale(dto.unitPrice()),
                trimOrNull(dto.unit()), trimOrNull(dto.unitDescr()));
        StockItem saved = stockItemRepository.save(item);
        return StockItemDTO.fromEntity(saved, manufacturer.getManuName());
    }

    /**
     * Alteração de item de estoque. A chave (stock_num + manu_code) não é alterável.
     * Origem: d4_stock.4gl:32 (update_stock - stub no 4GL)
     */
    @Transactional
    public StockItemDTO update(Integer stockNum, String manuCode, UpdateStockItemDTO dto) {
        StockItem item = findByStockNumAndManuCode(stockNum, manuCode);

        item.setDescription(trimOrNull(dto.description()));
        item.setUnitPrice(scale(dto.unitPrice()));
        item.setUnit(trimOrNull(dto.unit()));
        item.setUnitDescr(trimOrNull(dto.unitDescr()));

        StockItem updated = stockItemRepository.save(item);
        String manuName = manufacturerRepository.findById(updated.getId().getManuCode().trim())
                .map(Manufacturer::getManuName)
                .orElse("");
        return StockItemDTO.fromEntity(updated, manuName);
    }

    /**
     * Exclusão de item de estoque.
     * Regra RN-28: item referenciado por itens de pedido (tabela items) não pode ser excluído,
     * análoga à RN-07 (cliente com pedidos).
     * Origem: d4_stock.4gl:37 (delete_stock - stub no 4GL)
     */
    @Transactional
    public void delete(Integer stockNum, String manuCode) {
        StockItem item = findByStockNumAndManuCode(stockNum, manuCode);
        String code = item.getId().getManuCode().trim();

        if (orderItemRepository.existsByStockNumAndManuCode(item.getId().getStockNum(), code)) {
            throw new BusinessRuleException(
                    "This stock item is used in orders and can not be removed",
                    "STOCK_ITEM_IN_USE"
            );
        }

        stockItemRepository.delete(item);
    }

    private Manufacturer requireManufacturer(String manuCode) {
        return manufacturerRepository.findById(manuCode)
                .orElseThrow(() -> new BusinessRuleException(
                        "Manufacturer code '" + manuCode + "' is invalid. It does not exist in manufact table.",
                        "INVALID_MANUFACTURER_CODE"
                ));
    }

    private Map<String, String> manufacturerNames() {
        return manufacturerRepository.findAll().stream()
                .collect(Collectors.toMap(
                        m -> m.getManuCode().trim(),
                        m -> m.getManuName() != null ? m.getManuName().trim() : "",
                        (existing, replacement) -> existing
                ));
    }

    private BigDecimal scale(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private String trim(String str) {
        return str != null ? str.trim() : "";
    }

    private String trimOrNull(String str) {
        return str != null ? str.trim() : null;
    }

    private String cleanParam(String str) {
        return (str != null && !str.trim().isEmpty()) ? str.trim() : null;
    }
}
