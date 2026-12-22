package com.gabriel.store.seed;

import com.gabriel.store.entity.Product;
import com.gabriel.store.repository.ProductRepository;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Catálogo de exemplo. Só entra em um banco vazio, e o estoque inicial é o mesmo da Oficina.
 */
@Profile("!test")
@Component
public class DatabaseSeeder implements CommandLineRunner {

  private final ProductRepository products;

  /**
   * Monta o carregador.
   *
   * @param products catálogo
   */
  public DatabaseSeeder(ProductRepository products) {
    this.products = products;
  }

  @Override
  public void run(String... args) {
    if (products.count() > 0) {
      return;
    }
    products.saveAll(List.of(
        new Product("BAT-MOD", "Módulo de bateria 5 kWh", "Células de ferro e fosfato com gestão"
            + " própria. Quatro módulos dão cerca de 130 km a um compacto.",
            489_000, "eletrica", "4.9", 4),
        new Product("MOT-120", "Motor elétrico 120 cv", "Motor síncrono com inversor integrado,"
            + " 230 Nm desde a largada. Encaixa no câmbio original.",
            1_290_000, "eletrica", "4.8", 1),
        new Product("CHG-CBL", "Cabo de recarga 5 m",
            "Tipo 2, 7,4 kW, com trava e capa de borracha para chuva.",
            89_900, "eletrica", "4.7", 9),
        new Product("LGT-LED", "Farol redondo de LED",
            "Sete polegadas, luz de 6.000 K e aro de posição. Par com chicote pronto.",
            64_900, "acessorios", "4.8", 5),
        new Product("BRK-PAD", "Jogo de pastilhas",
            "Freio dianteiro em composto de cerâmica: pouco pó e silêncio na frenagem.",
            21_990, "freios", "4.6", 6),
        new Product("BRK-DSC", "Disco de freio ventilado",
            "Furado e ranhurado, 280 mm. Vendido por unidade.",
            38_900, "freios", "4.7", 5),
        new Product("CLN-FLD", "Fluido de arrefecimento 1 L",
            "Baixa condutividade, próprio para bateria e inversor.",
            5_990, "revisao", "4.5", 14),
        new Product("CAB-FLT", "Filtro de cabine",
            "Carvão ativado contra pó, pólen e cheiro de estrada.",
            4_590, "revisao", "4.4", 3),
        new Product("WHL-15", "Roda de liga aro 15",
            "Cinco raios, 6,5 polegadas de tala, acabamento diamantado.",
            74_900, "rodagem", "4.7", 8),
        new Product("SUS-KIT", "Par de amortecedores",
            "Regulagem de altura e de carga, com mola progressiva.",
            189_900, "rodagem", "4.8", 2),
        new Product("STW-35", "Volante de três raios",
            "Aro de 35 cm em couro perfurado, raios escovados.",
            45_900, "acessorios", "4.9", 3),
        new Product("KEY-OWL", "Chaveiro da coruja",
            "Cerâmica com olho âmbar. Brilha no escuro.",
            2_990, "acessorios", "5.0", 40)));
  }
}
