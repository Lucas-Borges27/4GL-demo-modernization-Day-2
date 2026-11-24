package com.informix.demo.repository;

import com.informix.demo.domain.Manufacturer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repositório para a entidade Manufacturer.
 * Origem: mkstore4.4gl:135,172
 */
@Repository
public interface ManufacturerRepository extends JpaRepository<Manufacturer, String> {
}
