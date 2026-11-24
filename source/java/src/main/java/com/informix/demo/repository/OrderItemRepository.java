package com.informix.demo.repository;

import com.informix.demo.domain.OrderItem;
import com.informix.demo.domain.OrderItemId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositório para a entidade OrderItem.
 * Origem: d4_orders.4gl:204,257-264
 */
@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, OrderItemId> {

    List<OrderItem> findByIdOrderNumOrderByIdItemNumAsc(Integer orderNum);

    void deleteByIdOrderNum(Integer orderNum);

    boolean existsByStockNumAndManuCode(Integer stockNum, String manuCode);
}
