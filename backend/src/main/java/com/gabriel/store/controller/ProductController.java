package com.gabriel.store.controller;

import com.gabriel.store.controller.dto.ProductDto;
import com.gabriel.store.service.CatalogService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Vitrine.
 */
@RestController
public class ProductController {

  private final CatalogService catalog;

  /**
   * Monta o controller.
   *
   * @param catalog serviço de catálogo
   */
  public ProductController(CatalogService catalog) {
    this.catalog = catalog;
  }

  /**
   * Lista os produtos.
   *
   * @return o catálogo
   */
  @GetMapping("/products")
  public List<ProductDto> getAll() {
    return catalog.getAll().stream().map(ProductDto::fromEntity).toList();
  }
}
