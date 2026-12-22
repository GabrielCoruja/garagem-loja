package com.gabriel.store.controller.advice;

import com.gabriel.store.controller.dto.ErrorMessageDto;
import com.gabriel.store.exception.ConflictException;
import com.gabriel.store.exception.InvalidOrderException;
import com.gabriel.store.exception.NotFoundException;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Traduz os erros em respostas que a tela entende. O que não está aqui segue para o Spring, que
 * responde 500 sem mostrar detalhes internos.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

  /**
   * O pedido não existe. Um número que nem tem o formato certo recebe a mesma resposta.
   *
   * @param error o erro
   * @return a frase
   */
  @ExceptionHandler({NotFoundException.class, MethodArgumentTypeMismatchException.class})
  @ResponseStatus(HttpStatus.NOT_FOUND)
  public ErrorMessageDto notFound(RuntimeException error) {
    return new ErrorMessageDto("Pedido não encontrado");
  }

  /**
   * O pedido não cabe na situação atual.
   *
   * @param error o erro
   * @return a frase
   */
  @ExceptionHandler
  @ResponseStatus(HttpStatus.CONFLICT)
  public ErrorMessageDto conflict(ConflictException error) {
    return new ErrorMessageDto(error.getMessage());
  }

  /**
   * Cupom ou produto que a Loja não conhece.
   *
   * @param error o erro
   * @return a frase
   */
  @ExceptionHandler
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public ErrorMessageDto invalid(InvalidOrderException error) {
    return new ErrorMessageDto(error.getMessage());
  }

  /**
   * Campos preenchidos de forma errada.
   *
   * @param error o erro
   * @return a frase e o problema de cada campo
   */
  @ExceptionHandler
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public ErrorMessageDto invalid(MethodArgumentNotValidException error) {
    Map<String, String> fields = error.getBindingResult().getFieldErrors().stream()
        .collect(Collectors.toMap(FieldError::getField,
            field -> String.valueOf(field.getDefaultMessage()), (first, second) -> first));
    String message = fields.getOrDefault("items", "Confira os campos");
    return new ErrorMessageDto(message, fields);
  }

  /**
   * O corpo do pedido não é um JSON que dê para ler.
   *
   * @param error o erro
   * @return a frase
   */
  @ExceptionHandler
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public ErrorMessageDto unreadable(HttpMessageNotReadableException error) {
    return new ErrorMessageDto("Não consegui ler os dados enviados");
  }
}
