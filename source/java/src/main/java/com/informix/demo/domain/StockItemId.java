package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

/**
 * Chave composta para a tabela stock (stock_num + manu_code).
 * Origem: mkstore4.4gl:170 (índice único stk_man_ix)
 */
@Embeddable
public class StockItemId implements Serializable {

    @Column(name = "stock_num", nullable = false)
    private Integer stockNum;

    @Column(name = "manu_code", length = 3, nullable = false)
    private String manuCode;

    public StockItemId() {
    }

    public StockItemId(Integer stockNum, String manuCode) {
        this.stockNum = stockNum;
        this.manuCode = manuCode;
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

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        StockItemId that = (StockItemId) o;
        return Objects.equals(stockNum, that.stockNum) &&
                Objects.equals(manuCode, that.manuCode);
    }

    @Override
    public int hashCode() {
        return Objects.hash(stockNum, manuCode);
    }

    @Override
    public String toString() {
        return "StockItemId{" +
                "stockNum=" + stockNum +
                ", manuCode='" + manuCode + '\'' +
                '}';
    }
}
