package com.gabriel.store.controller.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/**
 * Resposta de erro.
 *
 * @param message frase para quem usa a tela
 * @param errors  erro de cada campo, quando o problema é no preenchimento
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorMessageDto(String message, Map<String, String> errors) {

  /**
   * Erro que se explica só com a frase.
   *
   * @param message a frase
   */
  public ErrorMessageDto(String message) {
    this(message, null);
  }
}
