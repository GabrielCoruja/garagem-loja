package com.gabriel.store.service;

import com.gabriel.store.entity.Totals;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;

/**
 * Frete e cupons. Tudo em centavos, sem ponto flutuante. O navegador mostra uma prévia destes
 * valores, mas quem decide é este cálculo.
 */
@Service
public class PricingService {

  /** Frete cobrado abaixo do valor mínimo. */
  public static final int SHIPPING_FEE = 1_990;
  /** A partir daqui o frete é grátis. */
  public static final int FREE_SHIPPING_FROM = 19_900;

  private static final Map<String, Coupon> COUPONS = Map.of(
      "CORUJA10", new Coupon(10, 0, false, 0),
      "BEMVINDO20", new Coupon(0, 2_000, false, 10_000),
      "FRETEGRATIS", new Coupon(0, 0, true, 0));

  /**
   * Regra de um cupom.
   *
   * @param percent      desconto em porcentagem
   * @param fixedCents   desconto em centavos
   * @param freeShipping se zera o frete
   * @param minSubtotal  valor mínimo da compra
   */
  private record Coupon(int percent, int fixedCents, boolean freeShipping, int minSubtotal) {

    int discountOn(int subtotal) {
      int byPercent = (int) Math.round(subtotal * percent / 100.0);
      return Math.min(byPercent + fixedCents, subtotal);
    }
  }

  /**
   * Arruma o código digitado: sem espaços e em maiúsculas.
   *
   * @param code o que a pessoa digitou, ou nulo
   * @return o código, ou nulo se ela não digitou nada
   */
  public String normalize(String code) {
    return code == null || code.isBlank() ? null : code.trim().toUpperCase(Locale.ROOT);
  }

  /**
   * Diz se o cupom existe.
   *
   * @param code código já arrumado
   * @return verdadeiro se existir
   */
  public boolean exists(String code) {
    return COUPONS.containsKey(code);
  }

  /**
   * Calcula o pedido. Cupom abaixo do valor mínimo não dá erro, só não desconta.
   *
   * @param subtotal soma dos itens
   * @param code     cupom, ou nulo
   * @return os valores
   */
  public Totals calculate(int subtotal, String code) {
    Optional<Coupon> coupon = Optional.ofNullable(code).map(COUPONS::get)
        .filter(found -> subtotal >= found.minSubtotal());
    int discount = coupon.map(found -> found.discountOn(subtotal)).orElse(0);
    boolean free = subtotal >= FREE_SHIPPING_FROM
        || coupon.map(Coupon::freeShipping).orElse(false);
    int shipping = free ? 0 : SHIPPING_FEE;
    return new Totals(subtotal, discount, shipping, subtotal - discount + shipping);
  }
}
