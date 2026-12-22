package com.gabriel.store.repository;

import com.gabriel.store.entity.CustomerOrder;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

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
   * Pedidos que ainda esperam a Oficina e foram feitos antes de um momento. Traz só os números:
   * cada pedido é lido de novo, com a linha presa, na hora de mudar.
   *
   * @param moment feitos antes deste momento
   * @param max    quantos trazer
   * @return os números, do mais antigo ao mais novo
   */
  @Query("select o.id from CustomerOrder o"
      + " where o.status = com.gabriel.store.entity.OrderStatus.PENDING and o.createdAt < :moment"
      + " order by o.createdAt")
  List<UUID> findWaitingSince(Instant moment, Limit max);
}
