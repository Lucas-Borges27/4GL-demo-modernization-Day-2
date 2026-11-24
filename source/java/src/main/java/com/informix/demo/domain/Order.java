package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;

/**
 * Entidade que mapeia a tabela orders do banco stores.
 * Origem: mkstore4.4gl:101, forms/orderform.per, d4_orders.4gl
 */
@Entity
@Table(name = "orders")
public class Order implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "order_num", nullable = false)
    private Integer orderNum;

    @Column(name = "order_date")
    private LocalDate orderDate;

    @Column(name = "customer_num", nullable = false)
    private Integer customerNum;

    @Column(name = "ship_instruct", length = 40)
    private String shipInstruct;

    @Column(name = "backlog", length = 1)
    private String backlog;

    @Column(name = "po_num", length = 10)
    private String poNum;

    @Column(name = "ship_date")
    private LocalDate shipDate;

    @Column(name = "ship_weight", precision = 8, scale = 2)
    private BigDecimal shipWeight;

    @Column(name = "ship_charge", precision = 8, scale = 2)
    private BigDecimal shipCharge;

    @Column(name = "paid_date")
    private LocalDate paidDate;

    public Order() {
    }

    public Order(Integer orderNum, LocalDate orderDate, Integer customerNum,
                 String shipInstruct, String backlog, String poNum,
                 LocalDate shipDate, BigDecimal shipWeight, BigDecimal shipCharge,
                 LocalDate paidDate) {
        this.orderNum = orderNum;
        this.orderDate = orderDate;
        this.customerNum = customerNum;
        this.shipInstruct = shipInstruct;
        this.backlog = backlog;
        this.poNum = poNum;
        this.shipDate = shipDate;
        this.shipWeight = shipWeight;
        this.shipCharge = shipCharge;
        this.paidDate = paidDate;
    }

    public Integer getOrderNum() {
        return orderNum;
    }

    public void setOrderNum(Integer orderNum) {
        this.orderNum = orderNum;
    }

    public LocalDate getOrderDate() {
        return orderDate;
    }

    public void setOrderDate(LocalDate orderDate) {
        this.orderDate = orderDate;
    }

    public Integer getCustomerNum() {
        return customerNum;
    }

    public void setCustomerNum(Integer customerNum) {
        this.customerNum = customerNum;
    }

    public String getShipInstruct() {
        return shipInstruct;
    }

    public void setShipInstruct(String shipInstruct) {
        this.shipInstruct = shipInstruct;
    }

    public String getBacklog() {
        return backlog;
    }

    public void setBacklog(String backlog) {
        this.backlog = backlog;
    }

    public String getPoNum() {
        return poNum;
    }

    public void setPoNum(String poNum) {
        this.poNum = poNum;
    }

    public LocalDate getShipDate() {
        return shipDate;
    }

    public void setShipDate(LocalDate shipDate) {
        this.shipDate = shipDate;
    }

    public BigDecimal getShipWeight() {
        return shipWeight;
    }

    public void setShipWeight(BigDecimal shipWeight) {
        this.shipWeight = shipWeight;
    }

    public BigDecimal getShipCharge() {
        return shipCharge;
    }

    public void setShipCharge(BigDecimal shipCharge) {
        this.shipCharge = shipCharge;
    }

    public LocalDate getPaidDate() {
        return paidDate;
    }

    public void setPaidDate(LocalDate paidDate) {
        this.paidDate = paidDate;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Order order = (Order) o;
        return Objects.equals(orderNum, order.orderNum);
    }

    @Override
    public int hashCode() {
        return Objects.hash(orderNum);
    }

    @Override
    public String toString() {
        return "Order{" +
                "orderNum=" + orderNum +
                ", orderDate=" + orderDate +
                ", customerNum=" + customerNum +
                ", poNum='" + poNum + '\'' +
                '}';
    }
}
