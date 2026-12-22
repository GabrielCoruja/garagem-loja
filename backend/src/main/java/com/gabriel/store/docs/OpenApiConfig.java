package com.gabriel.store.docs;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Configuration;

/**
 * Documentação da API, em /swagger-ui.html.
 */
@Configuration
public class OpenApiConfig implements OpenApiCustomizer {

  @Override
  public void customise(OpenAPI openApi) {
    openApi.info(new Info()
        .title("Garagem Loja")
        .description("Pedidos de peças e acessórios da Garagem Coruja. O pedido é aceito na"
            + " hora e vai para a Oficina pelo RabbitMQ. Quem confirma é ela, dona do"
            + " estoque, e a resposta muda o pedido quando chegar.")
        .version("3.0.0"));
  }
}
