package com.informix.demo.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

/**
 * Entidade que mapeia a tabela customer do banco stores.
 * Origem: mkstore4.4gl:87, forms/custform.per, d4_cust.4gl
 */
@Entity
@Table(name = "customer")
public class Customer implements Serializable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "customer_num", nullable = false)
    private Integer customerNum;

    @Column(name = "fname", length = 15)
    private String fname;

    @Column(name = "lname", length = 15)
    private String lname;

    @Column(name = "company", length = 20)
    private String company;

    @Column(name = "address1", length = 20)
    private String address1;

    @Column(name = "address2", length = 20)
    private String address2;

    @Column(name = "city", length = 15)
    private String city;

    @Column(name = "state", length = 2)
    private String state;

    @Column(name = "zipcode", length = 5)
    private String zipcode;

    @Column(name = "phone", length = 18)
    private String phone;

    public Customer() {
    }

    public Customer(Integer customerNum, String fname, String lname, String company,
                    String address1, String address2, String city, String state,
                    String zipcode, String phone) {
        this.customerNum = customerNum;
        this.fname = fname;
        this.lname = lname;
        this.company = company;
        this.address1 = address1;
        this.address2 = address2;
        this.city = city;
        this.state = state;
        this.zipcode = zipcode;
        this.phone = phone;
    }

    public Integer getCustomerNum() {
        return customerNum;
    }

    public void setCustomerNum(Integer customerNum) {
        this.customerNum = customerNum;
    }

    public String getFname() {
        return fname;
    }

    public void setFname(String fname) {
        this.fname = fname;
    }

    public String getLname() {
        return lname;
    }

    public void setLname(String lname) {
        this.lname = lname;
    }

    public String getCompany() {
        return company;
    }

    public void setCompany(String company) {
        this.company = company;
    }

    public String getAddress1() {
        return address1;
    }

    public void setAddress1(String address1) {
        this.address1 = address1;
    }

    public String getAddress2() {
        return address2;
    }

    public void setAddress2(String address2) {
        this.address2 = address2;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getZipcode() {
        return zipcode;
    }

    public void setZipcode(String zipcode) {
        this.zipcode = zipcode;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Customer customer = (Customer) o;
        return Objects.equals(customerNum, customer.customerNum);
    }

    @Override
    public int hashCode() {
        return Objects.hash(customerNum);
    }

    @Override
    public String toString() {
        return "Customer{" +
                "customerNum=" + customerNum +
                ", fname='" + fname + '\'' +
                ", lname='" + lname + '\'' +
                ", company='" + company + '\'' +
                ", city='" + city + '\'' +
                ", state='" + state + '\'' +
                '}';
    }
}
