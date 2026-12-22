package com.gabriel.store.service;

import com.gabriel.store.entity.Product;
import com.gabriel.store.messaging.StoreEvents.StockLevel;
import com.gabriel.store.repository.ProductRepository;
import com.gabriel.store.stream.ChangeStream;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Catálogo, com a disponibilidade que a Oficina conta por mensagem.
 */
@Service
public class CatalogService {

  private final ProductRepository products;
  private final ChangeStream screens;

  /**
   * Monta o serviço.
   *
   * @param products catálogo
   * @param screens  telas abertas
   */
  public CatalogService(ProductRepository products, ChangeStream screens) {
    this.products = products;
    this.screens = screens;
  }

  /**
   * Lista os produtos.
   *
   * @return o catálogo inteiro
   */
  @Transactional(readOnly = true)
  public List<Product> getAll() {
    return products.findAll();
  }

  /**
   * Anota o estoque novo. Peça que a Loja não vende é ignorada.
   *
   * @param levels quanto sobrou de cada peça
   */
  @Transactional
  public void stockChanged(List<StockLevel> levels) {
    levels.forEach(level -> products.findById(level.sku())
        .ifPresent(product -> product.nowAvailable(level.available())));
    screens.changed();
  }
}
