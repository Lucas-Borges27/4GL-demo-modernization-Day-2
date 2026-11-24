package com.informix.demo.dto;

import com.informix.demo.domain.Manufacturer;

/**
 * DTO para consulta de fabricantes.
 * Origem: mkstore4.4gl:135 (tabela manufact), d4_main.4gl:108
 */
public record ManufacturerDTO(
        String manuCode,
        String manuName
) {
    public static ManufacturerDTO fromEntity(Manufacturer manufacturer) {
        if (manufacturer == null) return null;
        return new ManufacturerDTO(
                manufacturer.getManuCode() != null ? manufacturer.getManuCode().trim() : null,
                manufacturer.getManuName() != null ? manufacturer.getManuName().trim() : null
        );
    }
}
