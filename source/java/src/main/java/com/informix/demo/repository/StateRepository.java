package com.informix.demo.repository;

import com.informix.demo.domain.State;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositório para a entidade State.
 * Origem: mkstore4.4gl:141, d4_main.4gl:90 (SELECT * FROM state ORDER BY sname)
 */
@Repository
public interface StateRepository extends JpaRepository<State, String> {

    /**
     * Equivalente ao cursor c_state de get_states().
     * Origem: d4_main.4gl:90-93
     */
    List<State> findAllByOrderBySnameAsc();
}
