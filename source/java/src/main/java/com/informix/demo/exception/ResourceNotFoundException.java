package com.informix.demo.exception;

/**
 * Exceção lançada quando um recurso solicitado não é encontrado no banco stores.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
