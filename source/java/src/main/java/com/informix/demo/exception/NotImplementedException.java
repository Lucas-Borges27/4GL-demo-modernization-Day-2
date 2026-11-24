package com.informix.demo.exception;

/**
 * Exceção lançada para funcionalidades stub que no legado exibem "This option has not been implemented".
 * Origem: d4_orders.4gl:146,152; d4_stock.4gl:23,28,33,38; d4_report.4gl:268,273
 */
public class NotImplementedException extends RuntimeException {

    public NotImplementedException() {
        super("This option has not been implemented");
    }

    public NotImplementedException(String message) {
        super(message);
    }
}
