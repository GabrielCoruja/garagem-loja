package com.gabriel.store.controller.dto;

import com.gabriel.store.entity.CancelReason;
import com.gabriel.store.entity.Customer;
import com.gabriel.store.entity.CustomerOrder;
import com.gabriel.store.entity.MissingLine;
import com.gabriel.store.entity.OrderLine;
import com.gabriel.store.entity.OrderStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Pedido como aparece na tela.
 *
 * @param id            número completo, que funciona como senha para acompanhar
 * @param code          código curto
 * @param status        etapa
 * @param cancelReason  "customer" ou "timeout", quando foi cancelado
 * @param createdAt     quando foi feito
 * @param updatedAt     última mudança
 * @param couponCode    cupom usado
 * @param customer      quem compra
 * @param items         itens com o preço da compra
 * @param missing       o que faltou, quando foi recusado
 * @param subtotalCents soma dos itens
 * @param discountCents desconto
 * @param shippingCents frete
 * @param totalCents    total
 */
public record OrderDto(UUID id, String code, OrderStatus status, String cancelReason,
    Instant createdAt, Instant updatedAt, String couponCode, Customer customer,
    List<OrderLine> items, List<MissingLine> missing, int subtotalCents, int discountCents,
    int shippingCents, int totalCents) {

  /**
   * Converte o pedido.
   *
   * @param order pedido gravado
   * @return a resposta
   */
  public static OrderDto fromEntity(CustomerOrder order) {
    CancelReason reason = order.getCancelReason();
    return new OrderDto(order.getId(), order.getCode(), order.getStatus(),
        reason == null ? null : reason.asText(), order.getCreatedAt(), order.getUpdatedAt(),
        order.getCouponCode(), order.getCustomer(), List.copyOf(order.getItems()),
        List.copyOf(order.getMissing()),
        order.getSubtotalCents(), order.getDiscountCents(), order.getShippingCents(),
        order.getTotalCents());
  }
}
