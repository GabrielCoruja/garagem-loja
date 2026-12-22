package com.gabriel.store.controller.dto;

import com.gabriel.store.entity.Product;
import java.math.BigDecimal;

/**
 * Produto como aparece na vitrine.
 *
 * @param sku         código
 * @param name        nome
 * @param description texto
 * @param priceCents  preço em centavos
 * @param category    grupo
 * @param rating      nota
 * @param available   quantas existem na Oficina
 */
public record ProductDto(String sku, String name, String description, int priceCents,
    String category, BigDecimal rating, int available) {

  /**
   * Converte o produto.
   *
   * @param product produto gravado
   * @return a resposta
   */
  public static ProductDto fromEntity(Product product) {
    return new ProductDto(product.getSku(), product.getName(), product.getDescription(),
        product.getPriceCents(), product.getCategory(), product.getRating(),
        product.getAvailable());
  }
}
