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

    @Query("SELECT c FROM Customer c WHERE " +
            "(:fname IS NULL OR LOWER(c.fname) LIKE LOWER(CONCAT('%', :fname, '%'))) AND " +
            "(:lname IS NULL OR LOWER(c.lname) LIKE LOWER(CONCAT('%', :lname, '%'))) AND " +
            "(:company IS NULL OR LOWER(c.company) LIKE LOWER(CONCAT('%', :company, '%'))) AND " +
            "(:city IS NULL OR LOWER(c.city) LIKE LOWER(CONCAT('%', :city, '%'))) AND " +
            "(:state IS NULL OR UPPER(c.state) = UPPER(:state)) AND " +
            "(:zipcode IS NULL OR c.zipcode LIKE CONCAT('%', :zipcode, '%')) AND " +
            "(:phone IS NULL OR c.phone LIKE CONCAT('%', :phone, '%')) " +
            "ORDER BY c.lname ASC, c.fname ASC")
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
    @Query("SELECT c FROM Customer c WHERE " +
            "(:fname IS NULL OR LOWER(c.fname) LIKE LOWER(CONCAT('%', :fname, '%'))) AND " +
            "(:lname IS NULL OR LOWER(c.lname) LIKE LOWER(CONCAT('%', :lname, '%'))) AND " +
            "(:company IS NULL OR LOWER(c.company) LIKE LOWER(CONCAT('%', :company, '%'))) AND " +
            "(:city IS NULL OR LOWER(c.city) LIKE LOWER(CONCAT('%', :city, '%'))) AND " +
            "(:state IS NULL OR UPPER(c.state) = UPPER(:state)) AND " +
            "(:zipcode IS NULL OR c.zipcode LIKE CONCAT('%', :zipcode, '%')) AND " +
            "(:phone IS NULL OR c.phone LIKE CONCAT('%', :phone, '%')) " +
            "ORDER BY c.lname ASC, c.fname ASC")
    List<Customer> findByCriteriaPaged(
            @Param("fname") String fname,
            @Param("lname") String lname,
            @Param("company") String company,
            @Param("city") String city,
            @Param("state") String state,
            @Param("zipcode") String zipcode,
            @Param("phone") String phone,
            Pageable pageable
    );
}
