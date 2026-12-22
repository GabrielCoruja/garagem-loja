package com.gabriel.store.exception;

/**
 * O pedido tem algo que a Loja não reconhece. Vira resposta 400.
 */
public class InvalidOrderException extends RuntimeException {

  /**
   * Cria o erro.
   *
   * @param message frase para quem usa a tela
   */
  public InvalidOrderException(String message) {
    super(message);
  }
}
