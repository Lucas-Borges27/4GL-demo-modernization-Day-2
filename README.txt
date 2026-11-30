

==============================================================================
DIA 2 — Do 4GL ao Node.js, Qualidade e Uso Avançado
==============================================================================

Contexto:
  No Dia 1 o sistema legado Informix 4GL (d4 / West Coast Wholesalers) foi
  analisado, documentado e modernizado para uma primeira versao em Spring Boot.
  No Dia 2 o objetivo e gerar uma segunda implementacao moderna em Node.js,
  garantir a qualidade com casos de teste derivados do legado e produzir a
  documentacao final com o IBM Bob.

Entregaveis do Dia 1 (Entradas do Dia 2):
  docs/AS-IS.md             Documentacao completa do sistema legado: arquitetura,
                            inventario de fontes, menus, modelo de dados, fluxo
                            do pedido, regras de negocio e debitos tecnicos.
  docs/guia-modernizacao.md Guia de modernizacao com os prompts e requisitos
                            utilizado como base para a refatoracao em Node.js.
  source/java/              Aplicacao Spring Boot de referencia (Java 21, API
                            REST em /api/v1, Swagger, OpenPDF e telas web).
                            Serve como referencia de paridade para os Labs do Dia 2.

Estrutura dos Labs do Dia 2:
  Lab 0 — Quick Start com o IBM Bob
  Lab 1 — Refatoracao para Node.js (conecta ao Informix via porta DRDA 30902)
  Lab 2 — Geracao de casos de teste e documentacao final

------------------------------------------------------------------------------
Aplicacao Java / Spring Boot de Referencia (source/java)
------------------------------------------------------------------------------

Estrutura do codigo (source/java/src/main/java/com/informix/demo):
  domain/       Entidades JPA (Customer, Order, OrderItem, StockItem,
                Manufacturer, State)
  repository/   Repositorios Spring Data com consultas nativas Informix SQL
  service/      Regras de negocio (clientes, pedidos, estoque, faturas) e
                geradores de relatorios (Invoice, Labels, AR)
  web/          Controllers REST expostos em /api/v1/* com validacao Bean
                Validation e tratamento global de erros (RFC 9457)
  dto/          Records de entrada/saida da API com normalizacao de dados
  exception/    BusinessRuleException, ResourceNotFoundException,
                NotImplementedException

Telas web integradas (source/java/src/main/resources/static):
  index.html, customer.html, orders.html, invoice.html, stock.html,
  reports.html, report-ar.html, report-labels.html

Como rodar a referencia Java:
  cd source/java

  export INFORMIX_URL="jdbc:informix-sqli://<host>:<port>/stores:INFORMIXSERVER=<servername>"
  export INFORMIX_USER="informix"
  export INFORMIX_PASSWORD="<senha>"
  # SERVER_PORT e opcional (padrao: 8080)

  mvn spring-boot:run

  Aplicacao:  http://localhost:8080
  Swagger UI: http://localhost:8080/swagger-ui.html
  OpenAPI:    http://localhost:8080/api-docs

Endpoints da API (/api/v1/):
  GET/POST/PUT/DELETE  /api/v1/customers
  GET/POST/PUT/DELETE  /api/v1/orders
  GET                  /api/v1/orders/{id}/invoice
  GET/POST/PUT/DELETE  /api/v1/stock
  GET                  /api/v1/stock/manufacturers
  GET                  /api/v1/states
  GET                  /api/v1/reports/labels
  GET                  /api/v1/reports/accounts-receivable
  GET                  /api/v1/reports/backlog
  GET                  /api/v1/reports/stock-list

------------------------------------------------------------------------------
Regras de Negocio e Paridade Importantes (4GL -> Java -> Node.js):
  - Exclusao de cliente: bloqueada se houver pedidos ativos (RN-07).
  - Calculo de pedido: frete de 3,5% e imposto de 6,5% sobre os itens (RN-08).
  - Transacionalidade: cabecalho + itens em transacao atomica (BEGIN/COMMIT).
  - SERIAL: customer_num (>= 101) e order_num (>= 1001) gerados pelo banco.
  - UPSHIFT: campos state e manuCode sempre em maiusculas (RN-02).
  - Stubs: PUT/DELETE /orders/{id} retornam 501 Not Implemented (RN-09).
==============================================================================
