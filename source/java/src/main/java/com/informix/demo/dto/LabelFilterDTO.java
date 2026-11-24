package com.informix.demo.dto;

/**
 * Filtro por exemplo (QBE) para a seleção de clientes das etiquetas, sobre qualquer campo do cliente.
 * Equivale ao CONSTRUCT BY NAME ... ON customer.* do 4GL.
 * Origem: d4_report.4gl:55 (CONSTRUCT), d4_report.4gl:62-63 (where_part)
 */
public record LabelFilterDTO(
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
}
