package com.gabriel.store.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * Item de um pedido, com o preço do momento da compra.
 *
 * @param sku            código
 * @param name           nome
 * @param quantity       quantidade
 * @param unitPriceCents preço de uma unidade, em centavos
 */
@Embeddable
public record OrderLine(
    @Column(nullable = false, length = 12) String sku,
    @Column(nullable = false) String name,
    @Column(nullable = false) int quantity,
    @Column(nullable = false) int unitPriceCents
) {

}
