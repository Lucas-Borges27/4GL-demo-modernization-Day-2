package com.informix.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * DTO para criação de cliente.
 * Origem: custform.per, d4_cust.4gl:75 (input_cust)
 */
public record CreateCustomerDTO(
        @Size(max = 15, message = "First name must not exceed 15 characters")
        String fname,

        @NotBlank(message = "Last name is required")
        @Size(max = 15, message = "Last name must not exceed 15 characters")
        String lname,

        @Size(max = 20, message = "Company name must not exceed 20 characters")
        String company,

        @Size(max = 20, message = "Address line 1 must not exceed 20 characters")
        String address1,

        @Size(max = 20, message = "Address line 2 must not exceed 20 characters")
        String address2,

        @Size(max = 15, message = "City must not exceed 15 characters")
        String city,

        @Size(min = 2, max = 2, message = "State code must be exactly 2 characters")
        String state,

        @Size(max = 5, message = "Zipcode must not exceed 5 characters")
        String zipcode,

        @Size(max = 18, message = "Phone must not exceed 18 characters")
        String phone
) {
    public String normalizedState() {
        return state != null ? state.trim().toUpperCase() : null;
    }
}
