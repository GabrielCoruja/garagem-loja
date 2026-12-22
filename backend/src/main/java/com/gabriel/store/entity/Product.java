package com.gabriel.store.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/**
 * Produto do catálogo. O estoque é da Oficina: aqui fica só a última quantidade que ela contou.
 */
@Entity
@Table(name = "products")
public class Product {

  @Id
  @Column(length = 12)
  private String sku;

  @Column(nullable = false)
  private String name;

  @Column(nullable = false)
  private String description;

  @Column(nullable = false)
  private int priceCents;

  @Column(nullable = false, length = 30)
  private String category;

  @Column(nullable = false, precision = 2, scale = 1)
  private BigDecimal rating;

  @Column(nullable = false)
  private int available;

  /**
   * Usado pelo JPA.
   */
  protected Product() {
  }

  /**
   * Cria um produto.
   *
   * @param sku         código, o mesmo da gaveta na Oficina
   * @param name        nome
   * @param description texto da vitrine
   * @param priceCents  preço em centavos
   * @param category    grupo
   * @param rating      nota de 0 a 5
   * @param available   quantas a Oficina disse que tem
   */
  public Product(String sku, String name, String description, int priceCents, String category,
      String rating, int available) {
    this.sku = sku;
    this.name = name;
    this.description = description;
    this.priceCents = priceCents;
    this.category = category;
    this.rating = new BigDecimal(rating);
    this.available = available;
  }

  /**
   * Anota a quantidade que a Oficina acabou de contar.
   *
   * @param quantity quantas existem
   */
  public void nowAvailable(int quantity) {
    available = quantity;
  }

  public String getSku() {
    return sku;
  }

  public String getName() {
    return name;
  }

  public String getDescription() {
    return description;
  }

  public int getPriceCents() {
    return priceCents;
  }

  public String getCategory() {
    return category;
  }

  public BigDecimal getRating() {
    return rating;
  }

  public int getAvailable() {
    return available;
  }
}
