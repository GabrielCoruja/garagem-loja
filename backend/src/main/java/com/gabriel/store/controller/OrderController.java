package com.gabriel.store.controller;

import com.gabriel.store.controller.dto.OrderDto;
import com.gabriel.store.controller.dto.OrderRequestDto;
import com.gabriel.store.entity.CustomerOrder;
import com.gabriel.store.service.OrderService;
import jakarta.validation.Valid;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Pedidos. A criação responde 202: o pedido foi aceito, e a confirmação vem depois.
 */
@RestController
@RequestMapping("/orders")
public class OrderController {

  private final OrderService orders;
  private final TransactionTemplate transaction;

  /**
   * Monta o controller.
   *
   * @param orders      serviço de pedidos
   * @param transaction usado para montar a resposta com os itens carregados
   */
  public OrderController(OrderService orders, TransactionTemplate transaction) {
    this.orders = orders;
    this.transaction = transaction;
  }

  /**
   * Recebe um pedido. Repetir com a mesma Idempotency-Key devolve o pedido que já existe, mesmo
   * que as duas tentativas cheguem juntas.
   *
   * @param request o que o cliente quer
   * @param key     chave da tentativa
   * @return o pedido, esperando a Oficina
   */
  @PostMapping
  @ResponseStatus(HttpStatus.ACCEPTED)
  public OrderDto place(@Valid @RequestBody OrderRequestDto request,
      @RequestHeader(name = "Idempotency-Key", required = false) String key) {
    try {
      return answer(() -> orders.place(request, key));
    } catch (DataIntegrityViolationException sameKeyAtTheSameTime) {
      return answer(() -> orders.repeated(request, key).orElseThrow(() -> sameKeyAtTheSameTime));
    }
  }

  /**
   * Acompanha um pedido.
   *
   * @param id número do pedido
   * @return o pedido
   */
  @GetMapping("/{id}")
  public OrderDto find(@PathVariable UUID id) {
    return answer(() -> orders.find(id));
  }

  /**
   * Desiste de um pedido.
   *
   * @param id número do pedido
   * @return o pedido cancelado
   */
  @PostMapping("/{id}/cancel")
  public OrderDto cancel(@PathVariable UUID id) {
    return answer(() -> orders.cancel(id));
  }

  private OrderDto answer(Supplier<CustomerOrder> work) {
    return transaction.execute(status -> OrderDto.fromEntity(work.get()));
  }
}
