

==============================================================
DIA 2 - Modernizacao (Informix 4GL -> Java / Spring Boot)
==============================================================

Novidades do Dia 2:
  docs/AS-IS.md       Documentacao do sistema legado: arquitetura, inventario de
                      arquivos, menus, modelo de dados, fluxo do pedido, regras de
                      negocio e debitos tecnicos.
  source/java/        API REST e telas web que substituem o sistema 4GL d4, em
                      Java 21 + Spring Boot 3.3.5 (JPA, Informix JDBC, springdoc/
                      Swagger, relatorios com OpenPDF).

Estrutura de source/java/src/main/java/com/informix/demo:
  domain/       entidades JPA (Customer, Order, OrderItem, StockItem,
                Manufacturer, State)
  repository/   repositorios Spring Data
  service/      regras de negocio (clientes, pedidos, estoque, fatura, estados)
                e geradores de relatorio (Invoice, Labels, AR)
  web/          controllers REST e tratamento global de erros
  dto/          objetos de entrada e saida da API
  exception/    BusinessRuleException, ResourceNotFoundException,
                NotImplementedException

Telas web (source/java/src/main/resources/static):
  index, customer, orders, invoice, stock, reports, report-ar, report-labels

Como rodar:
  cd source/java
  definir as variaveis INFORMIX_URL, INFORMIX_USER e INFORMIX_PASSWORD
  (SERVER_PORT e opcional, padrao 8080)
  mvn spring-boot:run
  Swagger: /swagger-ui.html   |   OpenAPI: /api-docs

Fora do escopo (nao migrado): comando de sistema operacional (!), telas de
demonstracao (d4_demo.4gl) e ajuda por tecla (F1/CTRL-F).
