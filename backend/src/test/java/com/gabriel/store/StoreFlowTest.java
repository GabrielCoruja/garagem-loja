package com.gabriel.store;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.gabriel.store.entity.Product;
import com.gabriel.store.messaging.Inbox;
import com.gabriel.store.messaging.InboxRepository;
import com.gabriel.store.messaging.OutboxRepository;
import com.gabriel.store.repository.OrderRepository;
import com.gabriel.store.repository.ProductRepository;
import com.gabriel.store.service.OrderService;
import com.networknt.schema.InputFormat;
import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DisplayName("Loja")
class StoreFlowTest {

  private static final String CUSTOMER = "\"customer\":{\"name\":\"Bia Rocha\",\"email\":"
      + "\"bia@email.com\",\"cep\":\"30110-000\",\"address\":\"Rua A, 10\",\"city\":"
      + "\"Belo Horizonte\",\"payment\":\"pix\"}";

  @Autowired
  private MockMvc mvc;
  @Autowired
  private JsonMapper json;
  @Autowired
  private Inbox inbox;
  @Autowired
  private InboxRepository inboxRepository;
  @Autowired
  private OutboxRepository outbox;
  @Autowired
  private OrderRepository orders;
  @Autowired
  private ProductRepository products;
  @Autowired
  private OrderService service;

  @BeforeEach
  void cleanDatabase() {
    outbox.deleteAll();
    inboxRepository.deleteAllInBatch();
    orders.deleteAll();
    products.deleteAll();
    products.saveAll(List.of(
        new Product("KEY-OWL", "Chaveiro da coruja", "Brilha.", 2_990, "acessorios", "5.0", 40),
        new Product("MOT-120", "Motor 120 cv", "Forte.", 1_290_000, "eletrica", "4.8", 1)));
  }

  private static String order(String sku, int quantity) {
    return "{\"items\":[{\"sku\":\"" + sku + "\",\"quantity\":" + quantity + "}]," + CUSTOMER
        + "}";
  }

  private static MockHttpServletRequestBuilder place(String body) {
    return post("/orders").contentType(MediaType.APPLICATION_JSON).content(body);
  }

  private String placed(String sku, int quantity) throws Exception {
    String answer = mvc.perform(place(order(sku, quantity))).andExpect(status().isAccepted())
        .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    return json.readTree(answer).path("id").asString();
  }

  private void deliver(String type, Map<String, ?> data) {
    inbox.receive(json.writeValueAsString(Map.of("specversion", "1.0", "id",
        UUID.randomUUID().toString(), "type", type, "correlationid", "c1", "data", data))
        .getBytes(StandardCharsets.UTF_8));
  }

  private String statusOf(String id) throws Exception {
    return json.readTree(mvc.perform(get("/orders/" + id)).andReturn().getResponse()
        .getContentAsString(StandardCharsets.UTF_8)).path("status").asString();
  }

  private List<JsonNode> published() {
    return outbox.findTop50BySentAtIsNullOrderBySeqAsc().stream()
        .map(message -> json.readTree(message.getPayload())).toList();
  }

  @Test
  @DisplayName("Pedido novo: responde na hora, com o preço do servidor, e publica sem dados pessoais")
  void placesOrders() throws Exception {
    mvc.perform(place(order("KEY-OWL", 2).replace("\"quantity\":2",
            "\"quantity\":2,\"unitPriceCents\":1")))
        .andExpect(status().isAccepted())
        .andExpect(jsonPath("$.status").value("PENDING"))
        .andExpect(jsonPath("$.code").isString())
        .andExpect(jsonPath("$.items[0].unitPriceCents").value(2_990))
        .andExpect(jsonPath("$.totalCents").value(7_970))
        .andExpect(jsonPath("$.missing", hasSize(0)));

    JsonNode message = published().getFirst();
    assertThat(message.path("type").asString()).isEqualTo("order.created");
    assertThat(message.toString()).doesNotContain("bia@email.com").doesNotContain("Rua A");
  }

  @Test
  @DisplayName("A Oficina separou: o pedido é confirmado. Resposta repetida não muda nada")
  void confirms() throws Exception {
    String id = placed("KEY-OWL", 1);
    deliver("stock.reserved", Map.of("orderId", id, "items", List.of()));
    deliver("stock.rejected", Map.of("orderId", id, "missing", List.of()));

    assertThat(statusOf(id)).isEqualTo("CONFIRMED");
  }

  @Test
  @DisplayName("Faltou peça: o pedido é recusado e diz o que faltou")
  void rejects() throws Exception {
    String id = placed("MOT-120", 2);
    deliver("stock.rejected", Map.of("orderId", id, "missing",
        List.of(Map.of("sku", "MOT-120", "requested", 2, "available", 1))));

    mvc.perform(get("/orders/" + id))
        .andExpect(jsonPath("$.status").value("REJECTED"))
        .andExpect(jsonPath("$.missing[0].name").value("Motor 120 cv"))
        .andExpect(jsonPath("$.missing[0].available").value(1));
  }

  @Test
  @DisplayName("O estoque contado pela Oficina aparece na vitrine")
  void updatesAvailability() throws Exception {
    deliver("stock.changed", Map.of("items", List.of(
        Map.of("sku", "KEY-OWL", "available", 7), Map.of("sku", "NAO-VENDO", "available", 3))));

    mvc.perform(get("/products")).andExpect(status().isOk())
        .andExpect(jsonPath("$[?(@.sku == 'KEY-OWL')].available").value(7))
        .andExpect(jsonPath("$[?(@.sku == 'KEY-OWL')].rating").value(5.0));
  }

  @Test
  @DisplayName("Desistir de um pedido confirmado avisa a Oficina, uma vez só")
  void cancels() throws Exception {
    String id = placed("KEY-OWL", 1);
    deliver("stock.reserved", Map.of("orderId", id));
    mvc.perform(post("/orders/" + id + "/cancel"))
        .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"))
        .andExpect(jsonPath("$.cancelReason").value("customer"));
    mvc.perform(post("/orders/" + id + "/cancel"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message").value("Este pedido já foi encerrado"));

    assertThat(published().stream().map(message -> message.path("type").asString()))
        .containsExactly("order.created", "order.cancelled");
  }

  @Test
  @DisplayName("A resposta chegou depois da desistência: avisa de novo, para a peça voltar")
  void returnsLateReservations() throws Exception {
    String id = placed("KEY-OWL", 1);
    mvc.perform(post("/orders/" + id + "/cancel")).andExpect(status().isOk());
    deliver("stock.reserved", Map.of("orderId", id));

    assertThat(statusOf(id)).isEqualTo("CANCELLED");
    assertThat(published().stream().filter(message ->
        message.path("type").asString().equals("order.cancelled"))).hasSize(2);
  }

  @Test
  @DisplayName("Sem resposta no prazo, o pedido é cancelado")
  void expires() throws Exception {
    String id = placed("KEY-OWL", 1);

    assertThat(service.cancelExpired(Instant.now().plus(Duration.ofMinutes(9)))).isZero();
    assertThat(service.cancelExpired(Instant.now().plus(Duration.ofMinutes(11)))).isEqualTo(1);
    assertThat(statusOf(id)).isEqualTo("CANCELLED");
    assertThat(published().getLast().path("data").path("reason").asString()).isEqualTo("timeout");

    // A resposta atrasada repete o motivo verdadeiro
    deliver("stock.reserved", Map.of("orderId", id));
    assertThat(published()).hasSize(3);
    assertThat(published().getLast().path("data").path("reason").asString()).isEqualTo("timeout");
  }

  @Test
  @DisplayName("A mesma chave não compra duas vezes, nem quando as tentativas chegam juntas")
  void respectsIdempotencyKey() throws Exception {
    Callable<String> attempt = () -> json.readTree(mvc.perform(place(order("KEY-OWL", 1))
        .header("Idempotency-Key", "abc")).andExpect(status().isAccepted())
        .andReturn().getResponse().getContentAsString()).path("id").asString();

    List<Future<String>> answers;
    try (ExecutorService together = Executors.newFixedThreadPool(4)) {
      answers = together.invokeAll(List.of(attempt, attempt, attempt, attempt));
    }
    String first = answers.getFirst().get();
    for (Future<String> answer : answers) {
      assertThat(answer.get()).isEqualTo(first);
    }
    assertThat(orders.count()).isEqualTo(1);
    assertThat(published()).hasSize(1);

    mvc.perform(place(order("KEY-OWL", 9)).header("Idempotency-Key", "abc"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.message").value("Esta chave já foi usada em outro pedido"));
  }

  @ParameterizedTest
  @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
      "{\"items\":[],%s}|O carrinho está vazio",
      "{\"items\":[{\"sku\":\"XYZ\",\"quantity\":1}],%s}|Produto desconhecido: XYZ",
      "{\"items\":[{\"sku\":\"KEY-OWL\",\"quantity\":0}],%s}|Confira os campos",
      "{\"items\":[{\"sku\":\"KEY-OWL\",\"quantity\":1}],\"couponCode\":\"NADA\",%s}|Cupom inválido",
      "{\"items\":[{\"sku\":\"KEY-OWL\",\"quantity\":1}]}|Confira os campos",
      "nada disso|Não consegui ler os dados enviados"})
  @DisplayName("Pedido errado responde 400 com o motivo")
  void validates(String body, String message) throws Exception {
    mvc.perform(place(body.replace("%s", CUSTOMER)))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value(message));
    assertThat(orders.count()).isZero();
  }

  @Test
  @DisplayName("Pedido desconhecido responde 404, com ou sem o formato certo")
  void unknownOrders() throws Exception {
    mvc.perform(get("/orders/" + UUID.randomUUID())).andExpect(status().isNotFound());
    mvc.perform(get("/orders/qualquer")).andExpect(status().isNotFound())
        .andExpect(jsonPath("$.message").value("Pedido não encontrado"));
  }

  @Test
  @DisplayName("Mensagem que ninguém entende dá erro e não deixa rastro")
  void brokenMessages() {
    assertThatThrownBy(() -> deliver("stock.reserved", Map.of("orderId", "isto não é um id")))
        .isInstanceOf(IllegalArgumentException.class);
    assertThat(inboxRepository.count()).isZero();
  }

  @Test
  @DisplayName("Tudo o que a Loja publica respeita o contrato da garagem")
  void followsTheContract() throws Exception {
    String id = placed("KEY-OWL", 1);
    mvc.perform(post("/orders/" + id + "/cancel")).andExpect(status().isOk());

    Schema contract;
    try (InputStream file = getClass().getResourceAsStream("/garage-events.schema.json")) {
      contract = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12)
          .getSchema(file);
    }
    assertThat(published()).hasSize(2).allSatisfy(message ->
        assertThat(contract.validate(message.toString(), InputFormat.JSON)).isEmpty());
  }
}
