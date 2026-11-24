package com.informix.demo.dto;

import com.informix.demo.domain.State;

/**
 * DTO para consulta de estados.
 * Origem: mkstore4.4gl:141, d4_main.4gl:90
 */
public record StateDTO(
        String code,
        String sname
) {
    public static StateDTO fromEntity(State state) {
        if (state == null) return null;
        return new StateDTO(
                state.getCode() != null ? state.getCode().trim() : null,
                state.getSname() != null ? state.getSname().trim() : null
        );
    }
}
