package com.gabriel.store.service;

import com.gabriel.store.controller.dto.OrderRequestDto;
import com.gabriel.store.controller.dto.OrderRequestDto.ItemDto;
import com.gabriel.store.entity.CancelReason;
import com.gabriel.store.entity.CustomerOrder;
import com.gabriel.store.entity.MissingLine;
import com.gabriel.store.entity.OrderLine;
import com.gabriel.store.entity.OrderStatus;
import com.gabriel.store.entity.Product;
import com.gabriel.store.exception.ConflictException;
import com.gabriel.store.exception.InvalidOrderException;
import com.gabriel.store.exception.NotFoundException;
import com.gabriel.store.messaging.Outbox;
import com.gabriel.store.messaging.StoreEvents.Item;
import com.gabriel.store.messaging.StoreEvents.MissingItem;
import com.gabriel.store.messaging.StoreEvents.OrderCancelled;
import com.gabriel.store.messaging.StoreEvents.OrderCreated;
import com.gabriel.store.repository.OrderRepository;
import com.gabriel.store.repository.ProductRepository;
import com.gabriel.store.stream.ChangeStream;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Vida de um pedido. A Loja não pergunta nada à Oficina: ela publica o pedido, responde na hora
 * ao cliente e muda o estado quando a resposta chegar.
 */
@Service
public class OrderService {

  private final OrderRepository orders;
  private final ProductRepository products;
  private final PricingService pricing;
  private final Outbox outbox;
  private final ChangeStream screens;
  private final Duration stockDeadline;

  /**
   * Monta o serviço.
   *
   * @param orders        pedidos
   * @param products      catálogo
   * @param pricing       frete e cupons
   * @param outbox        caixa de saída das mensagens
   * @param screens       telas abertas
   * @param stockDeadline quanto tempo esperar a Oficina
   */
  public OrderService(OrderRepository orders, ProductRepository products, PricingService pricing,
      Outbox outbox, ChangeStream screens,
      @Value("${store.stock-deadline:PT10M}") Duration stockDeadline) {
    this.orders = orders;
    this.products = products;
    this.pricing = pricing;
    this.outbox = outbox;
    this.screens = screens;
    this.stockDeadline = stockDeadline;
  }

  /**
   * Recebe um pedido. O preço vem do catálogo do servidor: o que o navegador mandar é ignorado.
   *
   * @param request o que o cliente quer
   * @param key     chave que identifica esta tentativa, ou nulo
   * @return o pedido, esperando a Oficina
   */
  @Transactional
  public CustomerOrder place(OrderRequestDto request, String key) {
    Optional<CustomerOrder> repeated = repeated(request, key);
    if (repeated.isPresent()) {
      return repeated.get();
    }
    String coupon = pricing.normalize(request.couponCode());
    if (coupon != null && !pricing.exists(coupon)) {
      throw new InvalidOrderException("Cupom inválido");
    }
    List<OrderLine> lines = request.items().stream().map(this::toLine).toList();
    int subtotal = lines.stream().mapToInt(line -> line.unitPriceCents() * line.quantity()).sum();

    CustomerOrder order = new CustomerOrder(request.customer().toEntity(), lines, coupon,
        pricing.calculate(subtotal, coupon));
    if (key != null) {
      order.identifiedBy(key, request.fingerprint());
    }
    orders.saveAndFlush(order);
    outbox.publish("order.created", new OrderCreated(order.getId().toString(), lines.stream()
        .map(line -> new Item(line.sku(), line.quantity())).toList()));
    return order;
  }

  /**
   * Procura um pedido já feito com a mesma chave. A mesma chave com outro conteúdo é erro de quem
   * chamou, e não pode devolver em silêncio um pedido diferente.
   *
   * @param request o que o cliente quer
   * @param key     chave da tentativa, ou nulo
   * @return o pedido anterior, se existir
   */
  @Transactional(readOnly = true)
  public Optional<CustomerOrder> repeated(OrderRequestDto request, String key) {
    if (key == null) {
      return Optional.empty();
    }
    Optional<CustomerOrder> found = orders.findByIdempotencyKey(key);
    if (found.isPresent() && !request.fingerprint().equals(found.get().getRequestHash())) {
      throw new ConflictException("Esta chave já foi usada em outro pedido");
    }
    return found;
  }

  /**
   * Procura um pedido.
   *
   * @param id número
   * @return o pedido
   */
  @Transactional(readOnly = true)
  public CustomerOrder find(UUID id) {
    return orders.findById(id).orElseThrow(OrderService::unknownOrder);
  }

  /**
   * O cliente desistiu. Se as peças já estavam separadas, a mensagem faz a Oficina devolver.
   *
   * @param id número do pedido
   * @return o pedido cancelado
   */
  @Transactional
  public CustomerOrder cancel(UUID id) {
    CustomerOrder order = orders.findWithLockById(id).orElseThrow(OrderService::unknownOrder);
    if (!order.isPending() && order.getStatus() != OrderStatus.CONFIRMED) {
      throw new ConflictException("Este pedido já foi encerrado");
    }
    close(order, CancelReason.CUSTOMER);
    return order;
  }

  /**
   * A Oficina separou as peças. Se o pedido foi cancelado enquanto a resposta viajava, o
   * cancelamento é publicado de novo para as peças voltarem à gaveta.
   *
   * @param id número do pedido
   */
  @Transactional
  public void stockReserved(UUID id) {
    orders.findWithLockById(id).ifPresent(order -> {
      if (order.isPending()) {
        order.moveTo(OrderStatus.CONFIRMED);
        screens.changed();
      } else if (order.getStatus() == OrderStatus.CANCELLED) {
        announceCancellation(order);
      }
    });
  }

  /**
   * Faltou peça.
   *
   * @param id      número do pedido
   * @param missing o que faltou
   */
  @Transactional
  public void stockRejected(UUID id, List<MissingItem> missing) {
    orders.findWithLockById(id).filter(CustomerOrder::isPending).ifPresent(order -> {
      order.reject(missing.stream()
          .map(item -> new MissingLine(item.sku(), nameOf(item.sku()), item.requested(),
              item.available()))
          .toList());
      screens.changed();
    });
  }

  /**
   * Cancela os pedidos que a Oficina não respondeu no prazo.
   *
   * @param now o momento atual
   * @return quantos foram cancelados
   */
  @Transactional
  public int cancelExpired(Instant now) {
    int cancelled = 0;
    for (UUID id : orders.findWaitingSince(now.minus(stockDeadline), Limit.of(50))) {
      Optional<CustomerOrder> waiting = orders.findWithLockById(id)
          .filter(CustomerOrder::isPending);
      if (waiting.isPresent()) {
        close(waiting.get(), CancelReason.TIMEOUT);
        cancelled++;
      }
    }
    return cancelled;
  }

  private void close(CustomerOrder order, CancelReason reason) {
    order.cancel(reason);
    announceCancellation(order);
  }

  private void announceCancellation(CustomerOrder order) {
    outbox.publish("order.cancelled",
        new OrderCancelled(order.getId().toString(), order.getCancelReason().asText()));
  }

  private OrderLine toLine(ItemDto item) {
    Product product = products.findById(item.sku()).orElseThrow(() ->
        new InvalidOrderException("Produto desconhecido: " + item.sku()));
    return new OrderLine(product.getSku(), product.getName(), item.quantity(),
        product.getPriceCents());
  }

  private String nameOf(String sku) {
    return products.findById(sku).map(Product::getName).orElse(sku);
  }

  private static NotFoundException unknownOrder() {
    return new NotFoundException("Pedido não encontrado");
  }
}
