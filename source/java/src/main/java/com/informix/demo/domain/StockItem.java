package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Objects;

/**
 * Entidade que mapeia a tabela stock do banco stores.
 * Origem: mkstore4.4gl:125, d4_orders.4gl:309
 */
@Entity
@Table(name = "stock")
public class StockItem implements Serializable {

    @EmbeddedId
    private StockItemId id;

    @Column(name = "description", length = 15)
    private String description;

    @Column(name = "unit_price", precision = 8, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "unit", length = 4)
    private String unit;

    @Column(name = "unit_descr", length = 15)
    private String unitDescr;

    public StockItem() {
    }

    public StockItem(StockItemId id, String description, BigDecimal unitPrice, String unit, String unitDescr) {
        this.id = id;
        this.description = description;
        this.unitPrice = unitPrice;
        this.unit = unit;
        this.unitDescr = unitDescr;
    }

    public StockItemId getId() {
        return id;
    }

    public void setId(StockItemId id) {
        this.id = id;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public String getUnitDescr() {
        return unitDescr;
    }

    public void setUnitDescr(String unitDescr) {
        this.unitDescr = unitDescr;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        StockItem stockItem = (StockItem) o;
        return Objects.equals(id, stockItem.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }

    @Override
    public String toString() {
        return "StockItem{" +
                "id=" + id +
                ", description='" + description + '\'' +
                ", unitPrice=" + unitPrice +
                ", unit='" + unit + '\'' +
                ", unitDescr='" + unitDescr + '\'' +
                '}';
    }
}
