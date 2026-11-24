package com.informix.demo.repository;

import com.informix.demo.domain.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repositório para a entidade Order.
 * Origem: d4_cust.4gl:221 (count orders), d4_orders.4gl:245 (find orders by customer)
 */
@Repository
public interface OrderRepository extends JpaRepository<Order, Integer> {

    /**
     * Utilizado na validação da regra RN-07: impede exclusão de cliente com pedidos.
     * Origem: d4_cust.4gl:221-224
     */
    long countByCustomerNum(Integer customerNum);

    /**
     * Consulta pedidos de um cliente ordenados por número do pedido.
     * Origem: d4_orders.4gl:245
     */
    List<Order> findByCustomerNumOrderByOrderNumDesc(Integer customerNum);

    /**
     * Pedidos não pagos (paid_date IS NULL) com a soma de items.total_price, ordenados por cliente e pedido.
     * Pedidos sem itens ficam de fora, como no join com items do cursor do 4GL.
     * Cada linha: [customerNum, orderNum, orderDate, shipDate, soma dos itens].
     * Regra RN-23. Origem: d4_report.4gl:144-152 (cursor ar_list, ORDER BY 1,5) e GROUP SUM do ar_report
     */
    @Query("SELECT o.customerNum, o.orderNum, o.orderDate, o.shipDate, SUM(i.totalPrice) " +
            "FROM com.informix.demo.domain.Order o, com.informix.demo.domain.OrderItem i " +
            "WHERE o.orderNum = i.id.orderNum AND o.paidDate IS NULL " +
            "GROUP BY o.customerNum, o.orderNum, o.orderDate, o.shipDate " +
            "ORDER BY o.customerNum ASC, o.orderNum ASC")
    List<Object[]> findUnpaidOrderTotals();
}
