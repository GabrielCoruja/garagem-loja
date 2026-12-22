package com.gabriel.store.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.domain.Persistable;

/**
 * Pedido da Loja. Nasce esperando, e só a resposta da Oficina, a desistência do cliente ou o
 * prazo tiram ele desse estado.
 */
@Entity
@Table(name = "customer_orders")
public class CustomerOrder implements Persistable<UUID> {

  @Id
  private UUID id = UUID.randomUUID();

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private OrderStatus status = OrderStatus.PENDING;

  @Enumerated(EnumType.STRING)
  @Column(length = 20)
  private CancelReason cancelReason;

  @Column(nullable = false)
  private Instant createdAt = Instant.now();

  @Column(nullable = false)
  private Instant updatedAt = createdAt;

  @Column(length = 100, unique = true)
  private String idempotencyKey;

  @Column(length = 64)
  private String requestHash;

  @Column(length = 20)
  private String couponCode;

  @Embedded
  private Customer customer;

  @ElementCollection
  @CollectionTable(name = "customer_order_items", joinColumns = @JoinColumn(name = "order_id"))
  @OrderColumn(name = "item_index")
  private List<OrderLine> items = new ArrayList<>();

  @ElementCollection
  @CollectionTable(name = "customer_order_missing", joinColumns = @JoinColumn(name = "order_id"))
  @OrderColumn(name = "item_index")
  private List<MissingLine> missing = new ArrayList<>();

  @Column(nullable = false)
  private int subtotalCents;

  @Column(nullable = false)
  private int discountCents;

  @Column(nullable = false)
  private int shippingCents;

  @Column(nullable = false)
  private int totalCents;

  @Transient
  private boolean stored;

  /**
   * Usado pelo JPA.
   */
  protected CustomerOrder() {
  }

  /**
   * Cria um pedido.
   *
   * @param customer   quem compra
   * @param items      o que compra
   * @param couponCode cupom, ou nulo
   * @param totals     valores calculados no servidor
   */
  public CustomerOrder(Customer customer, List<OrderLine> items, String couponCode,
      Totals totals) {
    this.customer = customer;
    this.items = new ArrayList<>(items);
    this.couponCode = couponCode;
    this.subtotalCents = totals.subtotalCents();
    this.discountCents = totals.discountCents();
    this.shippingCents = totals.shippingCents();
    this.totalCents = totals.totalCents();
  }

  /**
   * Guarda a chave que identifica esta tentativa de compra, para repetir sem comprar de novo.
   *
   * @param key  chave enviada pelo cliente
   * @param hash resumo do que foi pedido com ela
   */
  public void identifiedBy(String key, String hash) {
    idempotencyKey = key;
    requestHash = hash;
  }

  /**
   * Muda o estado.
   *
   * @param next novo estado
   */
  public void moveTo(OrderStatus next) {
    status = next;
    updatedAt = Instant.now();
  }

  /**
   * Cancela o pedido.
   *
   * @param reason quem ou o que cancelou
   */
  public void cancel(CancelReason reason) {
    cancelReason = reason;
    moveTo(OrderStatus.CANCELLED);
  }

  /**
   * Fecha o pedido por falta de peça.
   *
   * @param lines o que faltou
   */
  public void reject(List<MissingLine> lines) {
    missing.addAll(lines);
    moveTo(OrderStatus.REJECTED);
  }

  /**
   * Diz se o pedido ainda espera a Oficina.
   *
   * @return verdadeiro enquanto não houver resposta
   */
  public boolean isPending() {
    return status == OrderStatus.PENDING;
  }

  /**
   * Código curto para mostrar na tela e falar no telefone.
   *
   * @return algo como GC-4F7A2
   */
  public String getCode() {
    return "GC-" + id.toString().substring(0, 5).toUpperCase(Locale.ROOT);
  }

  @Override
  public UUID getId() {
    return id;
  }

  /** O id nasce no código, então é preciso contar ao JPA se o pedido já está no banco. */
  @Override
  public boolean isNew() {
    return !stored;
  }

  @PostLoad
  @PostPersist
  void markStored() {
    stored = true;
  }

  public OrderStatus getStatus() {
    return status;
  }

  public CancelReason getCancelReason() {
    return cancelReason;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public Instant getUpdatedAt() {
    return updatedAt;
  }

  public String getRequestHash() {
    return requestHash;
  }

  public String getCouponCode() {
    return couponCode;
  }

  public Customer getCustomer() {
    return customer;
  }

  public List<OrderLine> getItems() {
    return items;
  }

  public List<MissingLine> getMissing() {
    return missing;
  }

  public int getSubtotalCents() {
    return subtotalCents;
  }

  public int getDiscountCents() {
    return discountCents;
  }

  public int getShippingCents() {
    return shippingCents;
  }

  public int getTotalCents() {
    return totalCents;
  }
}
