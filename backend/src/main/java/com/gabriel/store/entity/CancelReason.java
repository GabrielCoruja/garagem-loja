package com.gabriel.store.entity;

import java.util.Locale;

/**
 * Por que um pedido foi cancelado.
 */
public enum CancelReason {
  /** O cliente desistiu. */
  CUSTOMER,
  /** A Oficina não respondeu no prazo. */
  TIMEOUT;

  /**
   * Nome usado na API e nas mensagens.
   *
   * @return o nome em minúsculas
   */
  public String asText() {
    return name().toLowerCase(Locale.ROOT);
  }
}
