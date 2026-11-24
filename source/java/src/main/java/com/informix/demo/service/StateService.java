package com.informix.demo.service;

import com.informix.demo.domain.State;
import com.informix.demo.dto.StateDTO;
import com.informix.demo.exception.BusinessRuleException;
import com.informix.demo.exception.ResourceNotFoundException;
import com.informix.demo.repository.StateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Serviço de apoio para consulta e validação de estados.
 * Origem: d4_main.4gl:88-101 (get_states), d4_cust.4gl:260-283 (statehelp)
 */
@Service
@Transactional(readOnly = true)
public class StateService {

    private final StateRepository stateRepository;

    public StateService(StateRepository stateRepository) {
        this.stateRepository = stateRepository;
    }

    /**
     * Retorna a lista de todos os estados cadastrados ordenados pelo nome (sname).
     * Decisão de Modernização: remoção do limite técnico de 50 estados (d4_main.4gl:97).
     * Origem: d4_main.4gl:88-101
     */
    public List<StateDTO> findAll() {
        return stateRepository.findAllByOrderBySnameAsc()
                .stream()
                .map(StateDTO::fromEntity)
                .toList();
    }

    /**
     * Valida se o código de estado informado existe na tabela state.
     * Regra RN-03: estado validado contra a tabela state.
     * Origem: d4_cust.4gl:260-268 (statehelp)
     */
    public State validateState(String code) {
        if (code == null || code.trim().isEmpty()) {
            return null;
        }
        String normalizedCode = code.trim().toUpperCase();
        return stateRepository.findById(normalizedCode)
                .orElseThrow(() -> new BusinessRuleException(
                        "State code '" + normalizedCode + "' is invalid. It does not exist in state table.",
                        "INVALID_STATE_CODE"
                ));
    }

    public StateDTO findByCode(String code) {
        if (code == null) {
            throw new ResourceNotFoundException("State code cannot be null");
        }
        String normalizedCode = code.trim().toUpperCase();
        State state = stateRepository.findById(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("State not found with code: " + normalizedCode));
        return StateDTO.fromEntity(state);
    }
}
