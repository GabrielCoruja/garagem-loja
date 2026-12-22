package com.gabriel.store.controller.dto;

import com.gabriel.store.entity.Customer;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;

/**
 * Pedido enviado pelo cliente. Não tem preço de propósito: quem sabe o preço é o servidor.
 *
 * @param items      o que ele quer
 * @param couponCode cupom, se houver
 * @param customer   quem compra e onde entregar
 */
public record OrderRequestDto(
    @NotEmpty(message = "O carrinho está vazio")
    List<@Valid ItemDto> items,
    String couponCode,
    @Valid @NotNull(message = "Faltam os dados da entrega")
    CustomerDto customer
) {

  /**
   * Item do carrinho.
   *
   * @param sku      código
   * @param quantity quantidade
   */
  public record ItemDto(
      @NotBlank(message = "Informe o produto") String sku,
      @NotNull(message = "Informe a quantidade")
      @Min(value = 1, message = "Quantidade de 1 a 99")
      @Max(value = 99, message = "Quantidade de 1 a 99") Integer quantity
  ) {

  }

  /**
   * Dados da entrega.
   *
   * @param name    nome
   * @param email   e-mail
   * @param cep     CEP
   * @param address rua e número
   * @param city    cidade
   * @param payment forma de pagamento
   */
  public record CustomerDto(
      @NotBlank(message = "Informe o nome") String name,
      @NotBlank(message = "Informe o e-mail")
      @Email(message = "Confira o e-mail") String email,
      @NotBlank(message = "Informe o CEP")
      @Pattern(regexp = "^\\d{5}-?\\d{3}$", message = "CEP com 8 números") String cep,
      @NotBlank(message = "Informe o endereço") String address,
      @NotBlank(message = "Informe a cidade") String city,
      @NotBlank(message = "Escolha o pagamento")
      @Pattern(regexp = "^(pix|cartao|boleto)$", message = "Escolha pix, cartão ou boleto")
      String payment
  ) {

    /**
     * Monta os dados que ficam no pedido.
     *
     * @return o cliente
     */
    public Customer toEntity() {
      return new Customer(name.trim(), email.trim(), cep, address.trim(), city.trim(), payment);
    }
  }

  /**
   * Resumo do conteúdo, para saber se duas tentativas com a mesma chave pedem a mesma coisa.
   *
   * @return hash em hexadecimal
   */
  public String fingerprint() {
    try {
      byte[] hash = MessageDigest.getInstance("SHA-256")
          .digest(toString().getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(hash);
    } catch (NoSuchAlgorithmException impossible) {
      throw new IllegalStateException(impossible);
    }
  }
}
