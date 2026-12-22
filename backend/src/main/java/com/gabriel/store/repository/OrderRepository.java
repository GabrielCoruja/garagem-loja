package com.gabriel.store.repository;

import com.gabriel.store.entity.CustomerOrder;
import com.gabriel.store.entity.OrderStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

/**
 * Acesso aos pedidos.
 */
public interface OrderRepository extends JpaRepository<CustomerOrder, UUID> {

  /**
   * Lê um pedido e segura a linha até o fim da transação. Sem isso, a desistência do cliente e a
   * resposta da Oficina poderiam mudar o pedido ao mesmo tempo.
   *
   * @param id número do pedido
   * @return o pedido, se existir
   */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<CustomerOrder> findWithLockById(UUID id);

  /**
   * Procura o pedido feito com uma chave.
   *
   * @param key chave enviada pelo cliente
   * @return o pedido, se a chave já foi usada
   */
  Optional<CustomerOrder> findByIdempotencyKey(String key);

  /**
   * Pedidos que passaram do prazo.
   *
   * @param status estado procurado
   * @param limit  criados antes deste momento
   * @return os pedidos, do mais antigo ao mais novo
   */
  List<CustomerOrder> findTop50ByStatusAndCreatedAtBeforeOrderByCreatedAt(OrderStatus status,
      Instant limit);
}
