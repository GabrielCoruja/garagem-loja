# 🛒 Loja da Garagem Coruja

[![CI](https://github.com/GabrielCoruja/shopping_cart/actions/workflows/ci.yml/badge.svg)](https://github.com/GabrielCoruja/shopping_cart/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java_21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot_4.2-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-764ABC?style=flat-square&logo=redux&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_18-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ_4-FF6600?style=flat-square&logo=rabbitmq&logoColor=white)

Peças e acessórios para elétricos clássicos. O carro da vitrine começa vazio, e cada peça que entra no carrinho voa da prateleira para o lugar dela.

A Loja é um dos quatro sistemas da [Garagem Coruja](https://github.com/GabrielCoruja/GabrielCoruja.github.io/tree/main/garagem-central). Cada um tem o próprio servidor e o próprio banco, e eles só conversam por mensagens no RabbitMQ.

**Abra a demonstração: https://gabrielcoruja.github.io/garagem-loja/**

Ela roda sem instalar nada, com os quatro back-ends simulados no navegador. Nenhum pagamento é feito.

**Quer tentar quebrar?** O [desafio](https://gabrielcoruja.github.io/garagem-loja/?desafio) é este: compre duas vezes o último motor.

![Loja com a prateleira de peças de um lado e, do outro, o carro da vitrine recebendo as peças do carrinho](docs/tela.webp)

## O que ela faz

- **Vitrine:** doze peças, com busca, categorias e ordenação. O estoque mostrado é o da Oficina e muda na hora.
- **Carro que veste o carrinho:** rodas, motor, baterias e faróis aparecem no lugar certo. Com o kit completo, a carroceria desce.
- **Pedido acompanhado ao vivo:** a Loja aceita na hora e espera a Oficina separar as peças. A tela muda quando a resposta chega.
- **Recusa explicada:** se faltar peça, o pedido mostra qual faltou e quantas existem.
- **Cupons e frete:** `CORUJA10` dá 10%, `BEMVINDO20` tira R$ 20 a partir de R$ 100 e `FRETEGRATIS` zera o frete, que já é grátis a partir de R$ 199.

## Como ela conversa com os outros

| Mensagem | Direção | O que acontece |
| :-- | :-- | :-- |
| `order.created` | sai para a Oficina | Pede para separar as peças |
| `order.cancelled` | sai para a Oficina | O cliente desistiu ou o prazo venceu |
| `stock.reserved`, `stock.rejected` | chegam da Oficina | O pedido é confirmado, ou recusado com o que faltou |
| `stock.changed` | chega da Oficina | A vitrine mostra o estoque novo |

- **Vende com a Oficina desligada:** o pedido espera na fila e anda quando ela volta. Sem resposta em 10 minutos, é cancelado sozinho.
- **Caixa de saída:** a mensagem é gravada no banco junto com o pedido e só depois vai para o RabbitMQ. Se ele cair, a Loja continua vendendo.
- **Caixa de entrada:** o número de cada mensagem lida fica anotado, então a segunda cópia não faz nada.
- **Fila de erros:** três tentativas, com 5 segundos entre elas. Depois a mensagem vai para `store.dead` e as outras seguem.

O formato das mensagens é o [CloudEvents](https://cloudevents.io/), e os testes conferem cada uma com o contrato que fica na central.

## Rodar na sua máquina

Com Docker:

```sh
git clone https://github.com/GabrielCoruja/shopping_cart.git
cd shopping_cart
docker compose up --build
```

| Endereço | O que é |
| :-- | :-- |
| http://localhost:8083 | Tela |
| http://localhost:3003 | API |
| http://localhost:3003/swagger-ui/index.html | Documentação da API |
| http://localhost:15672 | Painel do RabbitMQ (guest, guest) |

Só com a Loja no ar, os pedidos ficam esperando a Oficina. Para ver a conversa inteira, use a [central](https://github.com/GabrielCoruja/GabrielCoruja.github.io/tree/main/garagem-central), que sobe os quatro sistemas juntos.

<details>
  <summary>Sem Docker, com banco na memória</summary>

Com Java 21 e Node.js 22 ou mais novo. O RabbitMQ é opcional: sem ele, as mensagens esperam no banco.

```sh
cd backend
./mvnw spring-boot:run   # http://localhost:3003
```

```sh
cd frontend
npm install
npm run dev              # http://localhost:5173, em demonstração
```

Para a tela usar a API, coloque o endereço dela em `frontend/public/config.js`.

</details>

## API

| Método | Rota | O que faz |
| :-- | :-- | :-- |
| `GET` | `/products` | Catálogo com preço e estoque |
| `POST` | `/orders` | Faz um pedido. Responde 202, porque a Oficina ainda vai separar |
| `GET` | `/orders/{id}` | Situação do pedido: `PENDING`, `CONFIRMED`, `REJECTED` ou `CANCELLED` |
| `POST` | `/orders/{id}/cancel` | Desiste do pedido e devolve as peças |
| `GET` | `/stream` | Avisa a tela quando algo muda (SSE) |

```sh
curl -X POST http://localhost:3003/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: pedido-da-bia-1" \
  -d '{
    "items": [{ "sku": "BRK-PAD", "quantity": 1 }],
    "couponCode": "CORUJA10",
    "customer": {
      "name": "Bia Rocha", "email": "bia@email.com", "cep": "30110-000",
      "address": "Rua A, 10", "city": "Belo Horizonte", "payment": "pix"
    }
  }'
```

## Por dentro

```
backend/src/main/java/com/gabriel/store/
├── controller/   # rotas, dados de entrada e saída e tratamento de erros
├── service/      # pedidos, preços, catálogo e prazo de resposta
├── messaging/    # caixa de saída, caixa de entrada e filas do RabbitMQ
├── entity/ e repository/
└── stream/       # aviso para as telas abertas
frontend/src/
├── shelf/        # prateleira, etiquetas de LED e filtros
├── car/          # o carro da vitrine e o voo das peças
├── cart/         # carrinho, cupom e totais
├── pages/        # catálogo, entrega e acompanhamento do pedido
├── api/          # RTK Query e aviso de mudanças
└── store/        # Redux: carrinho, filtros e pedidos deste navegador
```

- **O preço vem do servidor.** O navegador manda só o código e a quantidade. Mudar o valor na tela não muda o pedido.
- **Clicar duas vezes não compra duas vezes.** A chave `Idempotency-Key` devolve o mesmo pedido, e a mesma chave com outro conteúdo é recusada.
- **Dinheiro em centavos**, sempre inteiro. A conversão para reais acontece só na hora de mostrar.

## Testes

```sh
cd backend && ./mvnw verify
cd frontend && npm test
```

O primeiro comando roda também o Checkstyle, com o estilo do Google para Java. A cada push, o GitHub Actions repete os dois e liga a API com PostgreSQL e RabbitMQ de verdade.

## História

A primeira versão, de 2020, foi um exercício de Redux com três produtos fixos. A segunda virou uma loja completa, mas com preços e pedidos só no navegador. Esta ganhou o servidor, o estoque de verdade e o carro da vitrine.

## Licença

MIT. Veja [LICENSE](LICENSE).

Feito por [Gabriel Dalseco](https://www.linkedin.com/in/gabrieldalseco/).
