package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.Objects;

/**
 * Entidade que mapeia a tabela items do banco stores.
 * Origem: mkstore4.4gl:115, forms/orderform.per, d4_orders.4gl:204
 */
@Entity
@Table(name = "items")
public class OrderItem implements Serializable {

    @EmbeddedId
    private OrderItemId id;

    @Column(name = "stock_num", nullable = false)
    private Integer stockNum;

    @Column(name = "manu_code", length = 3, nullable = false)
    private String manuCode;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "total_price", precision = 8, scale = 2)
    private BigDecimal totalPrice;

    public OrderItem() {
    }

    public OrderItem(OrderItemId id, Integer stockNum, String manuCode, Integer quantity, BigDecimal totalPrice) {
        this.id = id;
        this.stockNum = stockNum;
        this.manuCode = manuCode;
        this.quantity = quantity;
        this.totalPrice = totalPrice;
    }

    public OrderItemId getId() {
        return id;
    }

    public void setId(OrderItemId id) {
        this.id = id;
    }

    public Integer getStockNum() {
        return stockNum;
    }

    public void setStockNum(Integer stockNum) {
        this.stockNum = stockNum;
    }

    public String getManuCode() {
        return manuCode;
    }

    public void setManuCode(String manuCode) {
        this.manuCode = manuCode;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public void setTotalPrice(BigDecimal totalPrice) {
        this.totalPrice = totalPrice;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        OrderItem orderItem = (OrderItem) o;
        return Objects.equals(id, orderItem.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }

    @Override
    public String toString() {
        return "OrderItem{" +
                "id=" + id +
                ", stockNum=" + stockNum +
                ", manuCode='" + manuCode + '\'' +
                ", quantity=" + quantity +
                ", totalPrice=" + totalPrice +
                '}';
    }
}
