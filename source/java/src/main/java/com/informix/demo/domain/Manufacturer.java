package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/**
 * Entidade que mapeia a tabela manufact do banco stores.
 * Origem: mkstore4.4gl:135, d4_main.4gl:108
 */
@Entity
@Table(name = "manufact")
public class Manufacturer implements Serializable {

    @Id
    @Column(name = "manu_code", length = 3, nullable = false)
    private String manuCode;

    @Column(name = "manu_name", length = 15)
    private String manuName;

    public Manufacturer() {
    }

    public Manufacturer(String manuCode, String manuName) {
        this.manuCode = manuCode;
        this.manuName = manuName;
    }

    public String getManuCode() {
        return manuCode;
    }

    public void setManuCode(String manuCode) {
        this.manuCode = manuCode;
    }

    public String getManuName() {
        return manuName;
    }

    public void setManuName(String manuName) {
        this.manuName = manuName;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Manufacturer that = (Manufacturer) o;
        return Objects.equals(manuCode, that.manuCode);
    }

    @Override
    public int hashCode() {
        return Objects.hash(manuCode);
    }

    @Override
    public String toString() {
        return "Manufacturer{" +
                "manuCode='" + manuCode + '\'' +
                ", manuName='" + manuName + '\'' +
                '}';
    }
}
