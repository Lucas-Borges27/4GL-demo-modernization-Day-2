package com.informix.demo.repository;

import com.informix.demo.domain.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositório para a entidade Customer.
 * Origem: d4_cust.4gl:119-125 (query_customer ordenado por lname)
 */
@Repository
public interface CustomerRepository extends JpaRepository<Customer, Integer>, JpaSpecificationExecutor<Customer> {

    List<Customer> findAllByOrderByLnameAsc();

    @Query(value =
            "SELECT * FROM customer WHERE " +
            "(:fname IS NULL OR LOWER(fname) LIKE '%' || LOWER(:fname) || '%') AND " +
            "(:lname IS NULL OR LOWER(lname) LIKE '%' || LOWER(:lname) || '%') AND " +
            "(:company IS NULL OR LOWER(company) LIKE '%' || LOWER(:company) || '%') AND " +
            "(:city IS NULL OR LOWER(city) LIKE '%' || LOWER(:city) || '%') AND " +
            "(:state IS NULL OR UPPER(state) = UPPER(:state)) AND " +
            "(:zipcode IS NULL OR zipcode LIKE '%' || :zipcode || '%') AND " +
            "(:phone IS NULL OR phone LIKE '%' || :phone || '%') " +
            "ORDER BY lname ASC, fname ASC",
            nativeQuery = true)
    List<Customer> findByCriteria(
            @Param("fname") String fname,
            @Param("lname") String lname,
            @Param("company") String company,
            @Param("city") String city,
            @Param("state") String state,
            @Param("zipcode") String zipcode,
            @Param("phone") String phone
    );

    /**
     * Mesma consulta de {@link #findByCriteria}, com paginação.
     */
    @Query(value =
            "SELECT SKIP :skip FIRST :first * FROM customer WHERE " +
            "(:fname IS NULL OR LOWER(fname) LIKE '%' || LOWER(:fname) || '%') AND " +
            "(:lname IS NULL OR LOWER(lname) LIKE '%' || LOWER(:lname) || '%') AND " +
            "(:company IS NULL OR LOWER(company) LIKE '%' || LOWER(:company) || '%') AND " +
            "(:city IS NULL OR LOWER(city) LIKE '%' || LOWER(:city) || '%') AND " +
            "(:state IS NULL OR UPPER(state) = UPPER(:state)) AND " +
            "(:zipcode IS NULL OR zipcode LIKE '%' || :zipcode || '%') AND " +
            "(:phone IS NULL OR phone LIKE '%' || :phone || '%') " +
            "ORDER BY lname ASC, fname ASC",
            nativeQuery = true)
    List<Customer> findByCriteriaPaged(
            @Param("fname") String fname,
            @Param("lname") String lname,
            @Param("company") String company,
            @Param("city") String city,
            @Param("state") String state,
            @Param("zipcode") String zipcode,
            @Param("phone") String phone,
            @Param("skip") int skip,
            @Param("first") int first
    );
}
