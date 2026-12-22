package com.gabriel.store.service;

import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Olha o relógio pelos pedidos que esperam a Oficina.
 */
@Component
public class DeadlineWatcher {

  private static final Logger LOG = LoggerFactory.getLogger(DeadlineWatcher.class);

  private final OrderService orders;

  /**
   * Monta o vigia.
   *
   * @param orders serviço de pedidos
   */
  public DeadlineWatcher(OrderService orders) {
    this.orders = orders;
  }

  /**
   * Passa de tempos em tempos.
   */
  @Scheduled(fixedDelayString = "${store.deadline-check-ms:15000}")
  public void check() {
    int cancelled = orders.cancelExpired(Instant.now());
    if (cancelled > 0) {
      LOG.info("{} pedidos cancelados por falta de resposta da Oficina", cancelled);
    }
  }
}
