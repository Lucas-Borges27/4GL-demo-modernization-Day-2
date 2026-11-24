package com.informix.demo.dto;

import com.informix.demo.domain.StockItem;
import java.math.BigDecimal;

/**
 * DTO para consulta de catálogo de estoque com dados de fabricante.
 * Origem: d4_main.4gl:108, d4_orders.4gl:78,309
 */
public record StockItemDTO(
        Integer stockNum,
        String manuCode,
        String manuName,
        String description,
        BigDecimal unitPrice,
        String unit,
        String unitDescr
) {
    public static StockItemDTO fromEntity(StockItem item, String manuName) {
        if (item == null) return null;
        return new StockItemDTO(
                item.getId() != null ? item.getId().getStockNum() : null,
                item.getId() != null && item.getId().getManuCode() != null ? item.getId().getManuCode().trim() : null,
                manuName != null ? manuName.trim() : null,
                item.getDescription() != null ? item.getDescription().trim() : null,
                item.getUnitPrice(),
                item.getUnit() != null ? item.getUnit().trim() : null,
                item.getUnitDescr() != null ? item.getUnitDescr().trim() : null
        );
    }
}
