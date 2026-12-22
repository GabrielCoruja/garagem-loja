package com.gabriel.store.entity;

/**
 * Valores de um pedido, em centavos.
 *
 * @param subtotalCents soma dos itens
 * @param discountCents desconto do cupom
 * @param shippingCents frete
 * @param totalCents    o que o cliente paga
 */
public record Totals(int subtotalCents, int discountCents, int shippingCents, int totalCents) {

}
