package com.gabriel.store;

import static org.assertj.core.api.Assertions.assertThat;

import com.gabriel.store.entity.Totals;
import com.gabriel.store.service.PricingService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

@DisplayName("Frete e cupons")
class PricingServiceTest {

  private final PricingService pricing = new PricingService();

  @ParameterizedTest(name = "R$ {0} centavos com {1}: desconto {2}, frete {3}, total {4}")
  @CsvSource(nullValues = "sem cupom", value = {
      "10000, sem cupom, 0, 1990, 11990",
      "19899, sem cupom, 0, 1990, 21889",
      "19900, sem cupom, 0, 0, 19900",
      "36689, CORUJA10, 3669, 0, 33020",
      "2990, CORUJA10, 299, 1990, 4681",
      "9999, BEMVINDO20, 0, 1990, 11989",
      "10000, BEMVINDO20, 2000, 1990, 9990",
      "2990, FRETEGRATIS, 0, 0, 2990"})
  void calculates(int subtotal, String coupon, int discount, int shipping, int total) {
    assertThat(pricing.calculate(subtotal, coupon))
        .isEqualTo(new Totals(subtotal, discount, shipping, total));
  }

  @Test
  @DisplayName("Aceita o cupom digitado de qualquer jeito")
  void normalizesCoupons() {
    assertThat(pricing.normalize("  coruja10 ")).isEqualTo("CORUJA10");
    assertThat(pricing.normalize("  ")).isNull();
    assertThat(pricing.exists("NADA")).isFalse();
  }
}
