package com.gabriel.store;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Loja da Garagem Coruja: catálogo e pedidos de peças e acessórios.
 */
@EnableScheduling
@SpringBootApplication
public class StoreApplication {

  /**
   * Ponto de partida da aplicação.
   *
   * @param args argumentos da linha de comando
   */
  public static void main(String[] args) {
    SpringApplication.run(StoreApplication.class, args);
  }
}
