package com.gabriel.store.messaging;

import com.gabriel.store.messaging.StoreEvents.StockChanged;
import com.gabriel.store.messaging.StoreEvents.StockRejected;
import com.gabriel.store.messaging.StoreEvents.StockReserved;
import com.gabriel.store.service.CatalogService;
import com.gabriel.store.service.OrderService;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Trata cada mensagem uma vez só. O registro da mensagem e a mudança no pedido ficam na mesma
 * transação.
 */
@Service
public class Inbox {

  private final InboxRepository repository;
  private final JsonMapper json;
  private final OrderService orders;
  private final CatalogService catalog;

  /**
   * Monta a caixa de entrada.
   *
   * @param repository mensagens já tratadas
   * @param json       conversor de JSON
   * @param orders     pedidos
   * @param catalog    catálogo
   */
  public Inbox(InboxRepository repository, JsonMapper json, OrderService orders,
      CatalogService catalog) {
    this.repository = repository;
    this.json = json;
    this.orders = orders;
    this.catalog = catalog;
  }

  /**
   * Lê e trata uma mensagem.
   *
   * @param body mensagem em JSON
   */
  @Transactional
  public void receive(byte[] body) {
    JsonNode envelope = json.readTree(body);
    String id = required(envelope, "id");
    String type = required(envelope, "type");
    if (repository.existsById(id)) {
      return;
    }
    repository.save(new InboxMessage(id, type));
    Conversation.during(envelope.path("correlationid").asString(id),
        () -> handle(type, envelope.path("data")));
  }

  private void handle(String type, JsonNode data) {
    switch (type) {
      case "stock.reserved" -> orders.stockReserved(
          UUID.fromString(json.treeToValue(data, StockReserved.class).orderId()));
      case "stock.rejected" -> {
        StockRejected refusal = json.treeToValue(data, StockRejected.class);
        orders.stockRejected(UUID.fromString(refusal.orderId()), refusal.missing());
      }
      case "stock.changed" ->
          catalog.stockChanged(json.treeToValue(data, StockChanged.class).items());
      default -> throw new IllegalArgumentException("Mensagem desconhecida: " + type);
    }
  }

  private static String required(JsonNode envelope, String field) {
    String value = envelope.path(field).asString("");
    if (value.isBlank()) {
      throw new IllegalArgumentException("Mensagem sem " + field);
    }
    return value;
  }
}
