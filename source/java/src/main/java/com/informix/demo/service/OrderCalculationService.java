package com.informix.demo.service;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Serviço de cálculo para totais de itens e total de tela de pedidos.
 * Origem: d4_orders.4gl:156-180 (order_total, item_total)
 */
@Service
public class OrderCalculationService {

    /**
     * Constante que preserva o multiplicador de cálculo do total corrente da tela do pedido.
     * Decisão de Modernização: Preservar o multiplicador 1,1 como constante nomeada com comentário de origem.
     * Origem: d4_orders.4gl:166 (LET order_total = 1.1 * order_total, correspondente a 3.5% de frete + 6.5% de imposto)
     */
    public static final BigDecimal SCREEN_TOTAL_TAX_AND_SHIPPING_MULTIPLIER = new BigDecimal("1.10");

    /**
     * Calcula o total de uma linha de item: quantidade * preço unitário.
     * Regra RN-12: Total do item.
     * Origem: d4_orders.4gl:172-180 (item_total)
     */
    public BigDecimal calculateItemTotal(int quantity, BigDecimal unitPrice) {
        if (unitPrice == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Calcula o subtotal da soma de todos os itens do pedido.
     */
    public BigDecimal calculateItemsSubtotal(List<BigDecimal> itemTotals) {
        if (itemTotals == null || itemTotals.isEmpty()) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return itemTotals.stream()
                .filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Calcula o total corrente exibido na tela do pedido (subtotal * 1.10).
     * Regra RN-13: Total corrente do pedido na tela.
     * Origem: d4_orders.4gl:156-170 (order_total) e forms/orderform.per:22
     */
    public BigDecimal calculateRunningTotal(BigDecimal itemsSubtotal) {
        if (itemsSubtotal == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return itemsSubtotal.multiply(SCREEN_TOTAL_TAX_AND_SHIPPING_MULTIPLIER).setScale(2, RoundingMode.HALF_UP);
    }
}
