package com.informix.demo.dto;

import com.informix.demo.domain.Customer;

/**
 * DTO de resposta para dados cadastrais de cliente.
 */
public record CustomerDTO(
        Integer customerNum,
        String fname,
        String lname,
        String company,
        String address1,
        String address2,
        String city,
        String state,
        String zipcode,
        String phone
) {
    public static CustomerDTO fromEntity(Customer entity) {
        if (entity == null) return null;
        return new CustomerDTO(
                entity.getCustomerNum(),
                entity.getFname() != null ? entity.getFname().trim() : null,
                entity.getLname() != null ? entity.getLname().trim() : null,
                entity.getCompany() != null ? entity.getCompany().trim() : null,
                entity.getAddress1() != null ? entity.getAddress1().trim() : null,
                entity.getAddress2() != null ? entity.getAddress2().trim() : null,
                entity.getCity() != null ? entity.getCity().trim() : null,
                entity.getState() != null ? entity.getState().trim() : null,
                entity.getZipcode() != null ? entity.getZipcode().trim() : null,
                entity.getPhone() != null ? entity.getPhone().trim() : null
        );
    }
}
