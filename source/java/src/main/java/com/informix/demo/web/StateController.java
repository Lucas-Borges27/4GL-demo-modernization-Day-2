package com.informix.demo.web;

import com.informix.demo.dto.StateDTO;
import com.informix.demo.service.StateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Controller REST para listagem e validação de estados.
 * Origem: d4_main.4gl:88-101 (get_states), d4_cust.4gl:260-283 (statehelp)
 */
@RestController
@RequestMapping("/api/v1/states")
@Tag(name = "States", description = "Endpoints de apoio para consulta de estados (Tabela State)")
public class StateController {

    private final StateService stateService;

    public StateController(StateService stateService) {
        this.stateService = stateService;
    }

    @GetMapping
    @Operation(summary = "Listar todos os estados", description = "Retorna todos os estados cadastrados para preenchimento de combos e validações.")
    public ResponseEntity<List<StateDTO>> findAll() {
        return ResponseEntity.ok(stateService.findAll());
    }

    @GetMapping("/{code}")
    @Operation(summary = "Obter estado por código (sigla)", description = "Valida e retorna os dados de um estado específico.")
    public ResponseEntity<StateDTO> getByCode(@PathVariable String code) {
        return ResponseEntity.ok(stateService.findByCode(code));
    }
}
