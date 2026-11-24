package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

/**
 * Chave composta para a tabela items (order_num + item_num).
 * Origem: mkstore4.4gl:115,167
 */
@Embeddable
public class OrderItemId implements Serializable {

    @Column(name = "order_num", nullable = false)
    private Integer orderNum;

    @Column(name = "item_num", nullable = false)
    private Integer itemNum;

    public OrderItemId() {
    }

    public OrderItemId(Integer orderNum, Integer itemNum) {
        this.orderNum = orderNum;
        this.itemNum = itemNum;
    }

    public Integer getOrderNum() {
        return orderNum;
    }

    public void setOrderNum(Integer orderNum) {
        this.orderNum = orderNum;
    }

    public Integer getItemNum() {
        return itemNum;
    }

    public void setItemNum(Integer itemNum) {
        this.itemNum = itemNum;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        OrderItemId that = (OrderItemId) o;
        return Objects.equals(orderNum, that.orderNum) &&
                Objects.equals(itemNum, that.itemNum);
    }

    @Override
    public int hashCode() {
        return Objects.hash(orderNum, itemNum);
    }

    @Override
    public String toString() {
        return "OrderItemId{" +
                "orderNum=" + orderNum +
                ", itemNum=" + itemNum +
                '}';
    }
}
