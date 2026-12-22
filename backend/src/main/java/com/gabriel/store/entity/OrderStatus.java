package com.gabriel.store.entity;

/**
 * Etapas de um pedido.
 */
public enum OrderStatus {
  /** Recebido, esperando a Oficina separar as peças. */
  PENDING,
  /** Peças separadas. */
  CONFIRMED,
  /** Faltou peça. */
  REJECTED,
  /** O cliente desistiu ou a Oficina não respondeu no prazo. */
  CANCELLED
}
