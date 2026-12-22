package com.gabriel.store.messaging;

import java.util.List;

/**
 * Conteúdo das mensagens que a Loja lê e publica. O contrato completo está no repositório
 * garagem-central, em contratos/eventos.schema.json.
 */
public final class StoreEvents {

  private StoreEvents() {
  }

  // ---------- Publicadas ----------

  /**
   * Pedido recebido, esperando o estoque (order.created). Só leva o que a Oficina precisa: nada
   * de nome, e-mail ou endereço do cliente.
   *
   * @param orderId número do pedido
   * @param items   peças pedidas
   */
  public record OrderCreated(String orderId, List<Item> items) {

  }

  /**
   * Pedido cancelado (order.cancelled).
   *
   * @param orderId número do pedido
   * @param reason  "customer" ou "timeout"
   */
  public record OrderCancelled(String orderId, String reason) {

  }

  /**
   * Peça e quantidade.
   *
   * @param sku      código
   * @param quantity quantidade
   */
  public record Item(String sku, int quantity) {

  }

  // ---------- Lidas ----------

  /**
   * A Oficina separou tudo (stock.reserved).
   *
   * @param orderId número do pedido
   */
  public record StockReserved(String orderId) {

  }

  /**
   * Faltou peça (stock.rejected).
   *
   * @param orderId número do pedido
   * @param missing o que faltou
   */
  public record StockRejected(String orderId, List<MissingItem> missing) {

  }

  /**
   * Peça que faltou.
   *
   * @param sku       código
   * @param requested quantas foram pedidas
   * @param available quantas existiam
   */
  public record MissingItem(String sku, int requested, int available) {

  }

  /**
   * O estoque mudou (stock.changed).
   *
   * @param items quanto sobrou de cada peça
   */
  public record StockChanged(List<StockLevel> items) {

  }

  /**
   * Quantidade disponível de uma peça.
   *
   * @param sku       código
   * @param available quantas existem
   */
  public record StockLevel(String sku, int available) {

  }
}
