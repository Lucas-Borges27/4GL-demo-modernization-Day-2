package com.informix.demo.repository;

import com.informix.demo.domain.StockItem;
import com.informix.demo.domain.StockItemId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositório para a entidade StockItem.
 * Origem: d4_main.4gl:106-118, d4_orders.4gl:309
 */
@Repository
public interface StockItemRepository extends JpaRepository<StockItem, StockItemId> {

    List<StockItem> findAllByOrderByIdStockNumAsc();
}
