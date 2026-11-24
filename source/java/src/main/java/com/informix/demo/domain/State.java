package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/**
 * Entidade que mapeia a tabela state do banco stores.
 * Origem: mkstore4.4gl:141, d4_main.4gl:90
 */
@Entity
@Table(name = "state")
public class State implements Serializable {

    @Id
    @Column(name = "code", length = 2, nullable = false)
    private String code;

    @Column(name = "sname", length = 15)
    private String sname;

    public State() {
    }

    public State(String code, String sname) {
        this.code = code;
        this.sname = sname;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getSname() {
        return sname;
    }

    public void setSname(String sname) {
        this.sname = sname;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        State state = (State) o;
        return Objects.equals(code, state.code);
    }

    @Override
    public int hashCode() {
        return Objects.hash(code);
    }

    @Override
    public String toString() {
        return "State{" +
                "code='" + code + '\'' +
                ", sname='" + sname + '\'' +
                '}';
    }
}
