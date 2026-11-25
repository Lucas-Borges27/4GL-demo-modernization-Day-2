# Guia de Modernização — 4GL-demo-modernization

> **Documento completo e autocontido para qualquer desenvolvedor executar a modernização do sistema legado Informix 4GL do início ao fim.**

`Informix 4GL → Java/Spring Boot` | `Português do Brasil` | `3 Prompts Prontos para Uso`

---

## Índice

1. [Visão Geral do Projeto](#1-visão-geral-do-projeto)
2. [Pré-requisitos Técnicos](#2-pré-requisitos-técnicos)
3. [Estrutura de Arquivos do Projeto](#3-estrutura-de-arquivos-do-projeto)
4. [Modelo de Dados](#4-modelo-de-dados)
5. [Regras de Negócio do Legado](#5-regras-de-negócio-do-legado)
6. [Os 3 Prompts de Modernização](#6-os-3-prompts-de-modernização)
7. [Passo a Passo de Execução](#7-passo-a-passo-de-execução)
8. [Critérios de Sucesso](#8-critérios-de-sucesso)
9. [Glossário Técnico 4GL](#9-glossário-técnico-4gl)

---

## 1. Visão Geral do Projeto

### O que é este projeto

**4GL-demo-modernization** é um projeto de modernização de uma aplicação legada escrita em **Informix 4GL**, linguagem de quarta geração da IBM usada extensivamente nos anos 1980–2000 para desenvolvimento de sistemas corporativos em terminais de texto (TUI). O sistema gerencia operações comerciais de uma distribuidora fictícia chamada *West Coast Wholesalers, Inc.*, controlando clientes, pedidos, itens de pedido e estoque no banco de dados relacional **Informix stores**.

### Estado atual — sistema legado

A aplicação existente é uma TUI (*Text User Interface*) que roda inteiramente em terminal de texto. O usuário navega por menus hierárquicos e preenche formulários de tela cheia. O código-fonte está organizado em arquivos `.4gl` (módulos de lógica) e `.per` (definições de formulários de tela). Há dependências diretas do runtime Informix que não existem em ambientes modernos.

> ⚠️ **Funções não implementadas (stubs)**  
> O sistema legado possui várias funções com apenas uma mensagem de erro. Estas são: **`update_order()`**, **`delete_order()`**, todo o módulo de estoque (**`add_stock`**, **`query_stock`**, **`update_stock`**, **`delete_stock`**), e dois relatórios (**`print_backlog`**, **`print_stock`**). A modernização deve implementar essas funcionalidades ausentes.

### Objetivo final da modernização

Transformar o sistema 4GL em uma aplicação moderna com:

- **Back-end REST** em Java com Spring Boot — expondo APIs JSON para todas as operações (clientes, pedidos, estoque, relatórios)
- **Front-end web** moderno (React ou similar) — substituindo a TUI por interface gráfica responsiva
- **Banco de dados** PostgreSQL (ou outro RDBMS moderno) — com esquema equivalente ao banco `stores` do Informix
- **Regras de negócio preservadas** — todos os cálculos, validações e fluxos do legado devem ser mantidos fielmente
- **Funcionalidades stub implementadas** — as 9 funções não implementadas no legado devem ser desenvolvidas na versão modernizada

### Funcionalidades do sistema

| Funcionalidade | Módulo Legado | Status no Legado |
| :--- | :--- | :--- |
| Manutenção de clientes (CRUD completo) | `d4_cust.4gl` | **Implementado** |
| Consulta de cliente com navegação (*browse*) | `d4_cust.4gl` | **Implementado** |
| Inclusão de pedido com múltiplos itens | `d4_orders.4gl` | **Implementado** |
| Consulta de pedido por cliente | `d4_orders.4gl` | **Implementado** |
| Geração de fatura (*invoice*) | `d4_orders.4gl` | **Implementado** |
| Relatório de etiquetas postais (*Labels*) | `d4_report.4gl` | **Implementado** |
| Relatório de contas a receber (*AR*) | `d4_report.4gl` | **Implementado** |
| Atualização de pedido (*ship/payment*) | `d4_orders.4gl` | *Stub — Não implementado* |
| Exclusão de pedido | `d4_orders.4gl` | *Stub — Não implementado* |
| CRUD completo de estoque | `d4_stock.4gl` | *Stub — Não implementado* |
| Relatório de backlog | `d4_report.4gl` | *Stub — Não implementado* |
| Relatório de lista de estoque | `d4_report.4gl` | *Stub — Não implementado* |

---

## 2. Pré-requisitos Técnicos

> ℹ️ **Leia antes de começar**  
> Você não precisa do runtime Informix 4GL instalado para realizar a modernização. O processo é de análise de código-fonte e geração de código moderno equivalente. Todos os arquivos `.4gl` e `.per` são texto simples que podem ser lidos em qualquer editor.

### O que você precisa ter disponível

| Ferramenta / Recurso | Para quê | Versão mínima |
| :--- | :--- | :--- |
| **IBM Bob (Assistente IA)** | Executar os 3 prompts de modernização | Qualquer versão com suporte a contexto de código |
| **Acesso ao repositório do projeto** | Ler os arquivos-fonte `.4gl` e `.per` | Branch `feature/fase-a-cadastros-pedidos` |
| **Java JDK** | Compilar e executar o back-end gerado | Java 17 ou superior |
| **Maven ou Gradle** | Gerenciar dependências do projeto Java | Maven 3.8+ ou Gradle 7+ |
| **PostgreSQL (ou H2 para dev)** | Banco de dados moderno equivalente ao `stores` | PostgreSQL 14+ ou H2 em memória |
| **Node.js + npm** | Front-end web (se aplicável ao prompt 3) | Node.js 18+ |
| **Editor de código** | Revisar e ajustar o código gerado | VS Code, IntelliJ IDEA ou similar |
| **Git** | Controle de versão e criação de branches | Git 2.x |

### Conhecimentos técnicos recomendados

- Java e Spring Boot (nível intermediário) — para revisar e ajustar o código back-end gerado
- SQL padrão (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOINs`) — para validar os queries gerados
- REST APIs e JSON — para validar os endpoints gerados
- HTML/CSS/JavaScript básico — para revisar o front-end
- Conceitos de CRUD — *Create, Read, Update, Delete*

Conhecimento de Informix 4GL **não é necessário** — o [Glossário Técnico na seção 9](#9-glossário-técnico-4gl) explica todos os termos que aparecem nos arquivos-fonte.

### Verificação do ambiente

Antes de executar os prompts, confirme que você consegue abrir e ler os arquivos do projeto no seu ambiente:

- Todos os arquivos em `src/` (8 arquivos `.4gl`)
- Todos os arquivos em `forms/` (2 arquivos `.per`)
- O arquivo `docs/AS-IS.html` (documentação técnica do estado atual)

---

## 3. Estrutura de Arquivos do Projeto

```text
4GL-demo-modernization/
├── README.txt                 ← resumo de 5 linhas do projeto
├── src/
│   ├── d4_main.4gl            ← ponto de entrada, menu principal
│   ├── d4_globals.4gl         ← variáveis globais e declaração do banco
│   ├── d4_cust.4gl            ← módulo de clientes (CRUD completo)
│   ├── d4_orders.4gl          ← módulo de pedidos (inclusão + consulta + fatura)
│   ├── d4_stock.4gl           ← módulo de estoque (todos stubs)
│   ├── d4_report.4gl          ← relatórios (labels + AR implementados)
│   ├── d4_demo.4gl            ← modo demonstração de código-fonte
│   └── mkstore4.4gl           ← utilitário de criação do banco de dados
└── forms/
    ├── custform.per           ← formulário de tela: cadastro de cliente
    └── orderform.per          ← formulário de tela: pedido com itens
```

### Módulos .4gl — descrição detalhada

| Arquivo | Papel no sistema | Funções principais |
| :--- | :--- | :--- |
| `d4_main.4gl` | **Ponto de entrada.** Contém o bloco `MAIN` que inicia a aplicação. Carrega os arrays de estados (`p_state`) e estoques (`p_stock`) na memória. Exibe o menu principal com as opções: Customer, Orders, Stock, Reports, Exit. Também contém funções auxiliares de exibição de mensagens e escape para o shell do SO. | `MAIN`, `bang()`, `mess()`, `ring_menu()`, `get_states()`, `get_stocks()` |
| `d4_globals.4gl` | **Variáveis globais compartilhadas.** Define `DATABASE stores` e declara todas as variáveis que são acessíveis em todos os módulos: o registro `p_customer`, o registro `p_orders`, o array de itens `p_items[10]`, o array de estoque `p_stock[30]` e o array de estados `p_state[50]`. Inclui os contadores `state_cnt`, `stock_cnt` e a variável `print_option` (`s`=screen, `f`=file, `p`=printer). Este arquivo não contém funções — só declarações. | — *(somente declarações GLOBALS)* |
| `d4_cust.4gl` | **Módulo de clientes.** Implementa CRUD completo da tabela `customer`. O menu CUSTOMER oferece: One-add (cadastrar um cliente), Many-add (cadastrar vários em sequência), Find-cust (pesquisa com filtros dinâmicos + navegação), Update-cust (editar cliente atual) e Delete-cust (excluir, com verificação de pedidos vinculados). Usa consultas dinâmicas via `CONSTRUCT` e cursor scrollável. | `customer()`, `add_customer()`, `input_cust()`, `query_customer()`, `update_customer()`, `delete_customer()`, `statehelp()` |
| `d4_orders.4gl` | **Módulo de pedidos.** O fluxo de inclusão (`add_order`) localiza o cliente, coleta dados do pedido e permite entrada de até 10 itens em array. Calcula totais em tempo real. Grava em transação (`BEGIN/COMMIT WORK`) e gera fatura automaticamente. `update_order` e `delete_order` são stubs. Contém o bloco `REPORT r_invoice` que formata a fatura com sales tax 6,5% e frete 3,5%. | `orders()`, `add_order()`, `order_total()`, `item_total()`, `insert_items()`, `get_order()`, `get_item()`, `invoice()`, `r_invoice()` |
| `d4_stock.4gl` | **Módulo de estoque — inteiramente stub.** O menu STOCK existe, mas todas as quatro operações (Add, Find, Update, Delete) mostram apenas a mensagem "This option has not been implemented". A modernização deverá implementar essas funcionalidades integralmente. | `stock()` [menu], `add_stock()`\*, `query_stock()`\*, `update_stock()`\*, `delete_stock()`\* |
| `d4_report.4gl` | **Relatórios.** Labels (etiquetas postais) e Accounts Receivable (AR) estão implementados. Labels usa `CONSTRUCT` para filtrar clientes por qualquer campo e gera etiquetas ordenadas por CEP. AR lista pedidos com `paid_date IS NULL`, agrupados por cliente. `print_backlog` e `print_stock` são stubs. Inclui menu de opções de saída (file/printer/screen). | `reports()`, `print_labels()`, `labels_report()`, `print_ar()`, `ar_report()`, `update_options()`, `print_backlog()`\*, `print_stock()`\* |
| `d4_demo.4gl` | **Modo demonstração.** Menu que exibe trechos do próprio código-fonte da aplicação como tutorial interativo. Usa a função de runtime `showhelp()` do Informix para mostrar conteúdo de um arquivo de help externo (`helpdemo`). Não tem impacto funcional — é apenas material educativo da demo original. | `demo()` |
| `mkstore4.4gl` | **Utilitário de setup do banco.** Aceita `-c` (create) ou `-d` (drop) como argumento. Com `-c`, cria o banco `stores` e todas as 7 tabelas (`customer`, `orders`, `items`, `stock`, `manufact`, `state`, `syscolatt`) com seus índices. Com `-d`, remove o banco. Essencial para entender o esquema completo — equivale ao script DDL do sistema. | `MAIN` |

*\* = função stub — contém apenas `ERROR "This option has not been implemented"`.*

### Formulários .per — descrição detalhada

| Arquivo | Papel no sistema | Campos e regras notáveis |
| :--- | :--- | :--- |
| `custform.per` | **Formulário de cliente.** Tela de cadastro de cliente usada em três contextos: módulo de clientes, popup dentro do módulo de pedidos (quando o cliente não existe) e relatório de etiquetas. Vinculado à tabela `customer`. | • `customer_num` — somente leitura (`NOENTRY`, gerado pelo banco)<br>• `phone` — máscara `###-###-#### XXXXX`<br>• `state` — automaticamente em maiúsculas (`UPSHIFT`)<br>• `fname` + `lname` + `company` + endereço completo |
| `orderform.per` | **Formulário de pedido.** Tela principal do módulo de pedidos. Exibe dados do cliente na parte superior, dados do cabeçalho do pedido no meio e um array de até 4 linhas visíveis de itens (de um máximo de 10 no array interno). Vinculado a 4 tabelas simultaneamente: `customer`, `orders`, `items`, `stock`. | • `s_items[4]` — screen record com 4 linhas visíveis<br>• `order_date` — valor padrão = `TODAY`<br>• `item_num`, `description`, `unit_price` — somente leitura (`NOENTRY`)<br>• `t_price` — campo de total calculado (`formonly`, tipo `MONEY`)<br>• `manu_code` — automaticamente em maiúsculas (`UPSHIFT`) |

---

## 4. Modelo de Dados

O banco de dados `stores` contém 7 tabelas. As definições exatas foram extraídas de `src/mkstore4.4gl`.

| Tabela | Descrição | Colunas principais | Chave primária |
| :--- | :--- | :--- | :--- |
| `customer` | Cadastro de clientes | `customer_num` (SERIAL/101), `fname`, `lname`, `company`, `address1`, `address2`, `city`, `state`, `zipcode`, `phone` | `customer_num` (auto-increment) |
| `orders` | Cabeçalho de pedidos | `order_num` (SERIAL/1001), `order_date`, `customer_num` (FK), `ship_instruct`, `backlog`, `po_num`, `ship_date`, `ship_weight`, `ship_charge`, `paid_date` | `order_num` (auto-increment) |
| `items` | Itens de pedido | `item_num` (SMALLINT), `order_num` (FK), `stock_num` (FK), `manu_code` (FK), `quantity`, `total_price` (MONEY) | `item_num` + `order_num` (composta) |
| `stock` | Catálogo de produtos | `stock_num` (SMALLINT), `manu_code` (FK), `description`, `unit_price` (MONEY), `unit`, `unit_descr` | `stock_num` + `manu_code` (composta) |
| `manufact` | Fabricantes | `manu_code` (CHAR/3), `manu_name` | `manu_code` |
| `state` | Tabela de estados dos EUA | `code` (CHAR/2), `sname` | `code` |
| `syscolatt` | Atributos visuais de colunas (metadata de UI) | `tabname`, `colname`, `seqno`, `color`, `inverse`, `underline`, `blink`, `def_format`, `condition` | `seqno` (SERIAL) |

### Relacionamentos

- `customer` → `orders`: um cliente pode ter zero ou mais pedidos
- `orders` → `items`: um pedido contém um ou mais itens
- `stock` → `items`: um produto pode aparecer em múltiplos itens
- `manufact` → `stock`: um fabricante produz múltiplos produtos
- `state` → `customer`: um estado pode ter múltiplos clientes

---

## 5. Regras de Negócio do Legado

> ℹ️ **Por que esta seção importa**  
> Estas regras estão embutidas no código 4GL e não existem em nenhum documento de requisitos separado. Elas **DEVEM** ser preservadas na versão modernizada. Os prompts da seção 6 referenciam estas regras.

| Regra | Descrição | Fonte no código |
| :--- | :--- | :--- |
| **RN-01** | Um pedido só pode ser criado se houver um cliente associado. Se nenhum cliente existir ou for selecionado, o sistema oferece um cadastro inline antes de prosseguir. | `d4_orders.4gl` → `add_order()` |
| **RN-02** | O total exibido em tela durante a entrada de itens é calculado como `SUM(total_price) × 1,10` (10% de imposto/frete estimado em tempo real). | `d4_orders.4gl` → `order_total()` |
| **RN-03** | Na fatura impressa: `sales_tax = 6,5%` do subtotal; `ship_charge = 3,5%` do subtotal. `Total final = subtotal + ship_charge + sales_tax`. | `d4_orders.4gl` → `r_invoice()` |
| **RN-04** | Cada item do pedido exige `stock_num`, `manu_code` e `quantity` válidos e não nulos. Se qualquer um estiver ausente, o sistema emite erro e não avança. | `d4_orders.4gl` → `add_order()`, `AFTER FIELD quantity` |
| **RN-05** | Máximo de 10 itens por pedido. Pedidos com mais de 10 itens no banco terão apenas os primeiros 10 exibidos, com aviso. | `d4_globals.4gl` (`ARRAY[10]`); `d4_orders.4gl` → `get_order()` |
| **RN-06** | Um cliente com pedidos vinculados **NÃO** pode ser excluído. O sistema verifica `COUNT` em orders antes de executar `DELETE`. | `d4_cust.4gl` → `delete_customer()` |
| **RN-07** | O código de estado do cliente é validado contra a tabela `state`. Se inválido, abre seletor de estados. O código selecionado substitui o digitado. | `d4_cust.4gl` → `statehelp()` |
| **RN-08** | `total_price` do item = `quantity × unit_price`. Calculado imediatamente após a saída do campo `quantity`. | `d4_orders.4gl` → `item_total()` |
| **RN-09** | Após inserir ou remover uma linha do array de itens, o `item_num` é renumerado sequencialmente (1, 2, 3...) a partir da posição atual. | `d4_orders.4gl` → `renum_items()` |
| **RN-10** | O relatório de Contas a Receber lista apenas pedidos com `paid_date IS NULL` (não pagos), agrupados por cliente. | `d4_report.4gl` → `print_ar()` |
| **RN-11** | Máximo de 50 estados em memória. Se o banco tiver mais de 50 estados, apenas os primeiros 50 (ordem alfabética) ficam disponíveis. | `d4_globals.4gl` (`ARRAY[50]`); `d4_main.4gl` → `get_states()` |
| **RN-12** | Máximo de 30 itens de estoque em memória para o seletor. Se o banco tiver mais de 30, apenas os primeiros 30 ficam disponíveis no seletor. | `d4_globals.4gl` (`ARRAY[30]`); `d4_main.4gl` → `get_stocks()` |

---

## 6. Os 3 Prompts de Modernização

> 🗒️ **Como usar estes prompts**  
> Cada prompt abaixo deve ser copiado integralmente e colado no IBM Bob (ou assistente IA configurado). Não é necessário adaptar o texto — os prompts já incluem todas as instruções e contexto necessários. O assistente lerá os arquivos do projeto diretamente. Leia a [seção 7 (Passo a Passo)](#7-passo-a-passo-de-execução) para saber a ordem correta de execução.

### Prompt 1 — Análise do Legado e Mapeamento de Entidades

#### PROMPT 1: Análise do sistema legado Informix 4GL e mapeamento para arquitetura moderna

```text
Você é um especialista em modernização de sistemas legados. Preciso que você analise completamente o projeto 4GL-demo-modernization e produza um documento de mapeamento técnico detalhado que servirá como base para a geração de código nas etapas seguintes.

O projeto é uma aplicação Informix 4GL que gerencia clientes, pedidos, estoque e relatórios de uma distribuidora. Os arquivos estão em:
- src/d4_globals.4gl   — variáveis globais e banco de dados
- src/d4_main.4gl      — ponto de entrada e menu principal
- src/d4_cust.4gl      — módulo de clientes (CRUD)
- src/d4_orders.4gl    — módulo de pedidos (inclusão + fatura)
- src/d4_stock.4gl     — módulo de estoque (stubs)
- src/d4_report.4gl    — relatórios (labels + contas a receber)
- src/mkstore4.4gl     — criação do banco de dados (DDL)
- forms/custform.per   — formulário de tela: cliente
- forms/orderform.per  — formulário de tela: pedido

Leia todos esses arquivos e produza um documento de mapeamento com as seguintes seções:

**SEÇÃO 1 — Inventário de Entidades de Negócio**
Para cada tabela do banco stores (customer, orders, items, stock, manufact, state):
- Nome da entidade moderna (em inglês, estilo Java Bean)
- Campos com seus tipos 4GL e os tipos Java equivalentes
- Restrições (NOT NULL, UNIQUE, FK)
- Nome do endpoint REST sugerido (ex: /api/customers)

**SEÇÃO 2 — Inventário de Operações (APIs REST)**
Para cada função implementada nos arquivos .4gl (excluindo stubs), crie uma linha com:
- Verbo HTTP (GET, POST, PUT, DELETE)
- Path do endpoint
- Parâmetros de entrada
- Retorno esperado
- Regra de negócio associada (use os IDs RN-01 a RN-12 listados abaixo)

As regras de negócio do legado são:
RN-01: Pedido exige cliente associado; oferece cadastro inline se não existir
RN-02: Total exibido = SUM(itens) × 1,10 (imposto/frete estimado)
RN-03: Fatura: sales_tax = 6,5%; ship_charge = 3,5% do subtotal
RN-04: Item exige stock_num + manu_code + quantity válidos
RN-05: Máximo 10 itens por pedido
RN-06: Cliente com pedidos vinculados não pode ser excluído
RN-07: Estado do cliente validado contra tabela state
RN-08: total_price do item = quantity × unit_price
RN-09: item_num renumerado sequencialmente após insert/delete
RN-10: AR lista apenas pedidos com paid_date IS NULL
RN-11: Máximo 50 estados em memória
RN-12: Máximo 30 itens de estoque no seletor

**SEÇÃO 3 — Operações a Implementar (Stubs)**
Liste todas as operações que são stubs no legado e que DEVEM ser implementadas na versão moderna. Para cada uma:
- Nome da função stub original
- Descrição do comportamento esperado (inferido do contexto do sistema)
- Endpoint REST sugerido
- Regras de negócio que provavelmente se aplicam

**SEÇÃO 4 — Mapa de Dependências**
Mostre quais módulos .4gl dependem de quais outros e quais tabelas cada módulo acessa. Formato sugerido: tabela com colunas Módulo | Depende de | Lê tabelas | Escreve tabelas.

**SEÇÃO 5 — Riscos e Decisões de Modernização**
Liste os principais pontos de atenção ao modernizar este sistema:
- Funcionalidades específicas do runtime Informix sem equivalente direto
- Lógica de negócio embutida em camadas erradas (ex: cálculos dentro de REPORT)
- SQL dinâmico via CONSTRUCT (risco de SQL injection no legado)
- Arrays de tamanho fixo (p_items[10], p_stock[30], p_state[50])
- Para cada risco, sugira a abordagem moderna recomendada

Ao final, sintetize em uma tabela resumo: total de endpoints a criar (separando implementados no legado vs stubs a implementar), total de entidades, e uma estimativa de complexidade (Baixa / Média / Alta) para cada módulo.

Formate a saída como um documento estruturado, claro e completo. Ele será usado como input para o próximo prompt de geração de código.
```

---

### Prompt 2 — Geração do Back-end Java Spring Boot

#### PROMPT 2: Geração completa do back-end Spring Boot com base na análise do Prompt 1

```text
Você é um especialista em Java Spring Boot. Com base na análise do sistema legado Informix 4GL produzida na etapa anterior (Prompt 1), gere o código completo do back-end moderno em Java Spring Boot.

**CONTEXTO DO SISTEMA**
O sistema gerencia clientes, pedidos com múltiplos itens, estoque e relatórios de uma distribuidora. O banco de dados moderno será PostgreSQL. As entidades principais são: Customer, Order, OrderItem, Stock, Manufacturer, State.

**REGRAS DE NEGÓCIO OBRIGATÓRIAS (devem estar presentes no código gerado)**
- RN-01: POST /api/orders deve validar que customer_id existe antes de criar o pedido
- RN-02: O DTO de resposta de pedido deve incluir um campo calculado displayTotal = SUM(itens) × 1,10
- RN-03: O serviço de fatura deve calcular: salesTax = subtotal × 0,065; shipCharge = subtotal × 0,035; total = subtotal + shipCharge + salesTax
- RN-04: Cada OrderItem deve ter stockNum, manuCode e quantity obrigatórios e não nulos
- RN-05: Um pedido pode ter no máximo 10 itens. Validar no service antes de persistir
- RN-06: DELETE /api/customers/{id} deve retornar HTTP 409 Conflict se o cliente tiver pedidos vinculados
- RN-07: O campo state do cliente deve ser validado contra a tabela state. Retornar HTTP 422 se inválido
- RN-08: total_price de cada item = quantity × unit_price. Calculado no service, não no front-end
- RN-09: Após qualquer insert/delete de item em um pedido, o campo item_num deve ser renumerado sequencialmente (1, 2, 3...)
- RN-10: GET /api/reports/accounts-receivable deve retornar apenas pedidos com paid_date nulo

**ESTRUTURA DO PROJETO A GERAR**
Gere os seguintes arquivos completos (com todo o código, sem placeholders):

1. **pom.xml** — com dependências: spring-boot-starter-web, spring-boot-starter-data-jpa, spring-boot-starter-validation, postgresql driver, lombok, mapstruct

2. **src/main/resources/application.yml** — configuração do datasource PostgreSQL, JPA/Hibernate com ddl-auto=validate, porta 8080

3. **src/main/resources/db/migration/V1__init.sql** — script Flyway com CREATE TABLE para todas as tabelas (customer, orders, items, stock, manufact, state), com tipos PostgreSQL equivalentes aos tipos Informix do legado (SERIAL → BIGSERIAL, CHAR → VARCHAR, MONEY → NUMERIC(10,2), DATE → DATE)

4. **Entidades JPA** (uma classe por arquivo) em pacote com.westcoast.domain:
   - Customer.java — com @Entity, @Table, @Id, @GeneratedValue, campos mapeados, @OneToMany para orders
   - Order.java — com @ManyToOne para Customer, @OneToMany para items
   - OrderItem.java — com @ManyToOne para Order e Stock
   - Stock.java — com @EmbeddedId ou @IdClass para chave composta (stock_num + manu_code)
   - Manufacturer.java
   - State.java

5. **Repositórios Spring Data JPA** em pacote com.westcoast.repository:
   - CustomerRepository.java — com método countByIdExistsInOrders()
   - OrderRepository.java — com método findByCustomerId()
   - OrderItemRepository.java
   - StockRepository.java
   - StateRepository.java

6. **DTOs de request e response** em pacote com.westcoast.dto:
   - CustomerRequest.java e CustomerResponse.java
   - OrderRequest.java (com lista de OrderItemRequest) e OrderResponse.java (com displayTotal calculado)
   - OrderItemRequest.java e OrderItemResponse.java
   - StockRequest.java e StockResponse.java
   - InvoiceResponse.java (com salesTax, shipCharge, total)

7. **Services** em pacote com.westcoast.service:
   - CustomerService.java — CRUD completo; implementar lógica de RN-06 e RN-07
   - OrderService.java — add, find, update (ship/payment), delete; implementar RN-01, RN-04, RN-05, RN-08, RN-09
   - StockService.java — CRUD completo (funcionalidade que era stub no legado)
   - InvoiceService.java — geração de fatura com RN-03
   - ReportService.java — labels (filtro por qualquer campo) e accounts receivable (RN-10)

8. **Controllers REST** em pacote com.westcoast.controller:
   - CustomerController.java — GET /api/customers, GET /api/customers/{id}, POST /api/customers, PUT /api/customers/{id}, DELETE /api/customers/{id}
   - OrderController.java — GET /api/orders, GET /api/orders/{id}, POST /api/orders, PUT /api/orders/{id}/shipping, PUT /api/orders/{id}/payment, DELETE /api/orders/{id}
   - StockController.java — GET /api/stocks, GET /api/stocks/{stockNum}/{manuCode}, POST /api/stocks, PUT /api/stocks/{stockNum}/{manuCode}, DELETE /api/stocks/{stockNum}/{manuCode}
   - ReportController.java — GET /api/reports/labels (com query params para filtro), GET /api/reports/accounts-receivable
   - StateController.java — GET /api/states (lista todos para o seletor de estados)

9. **GlobalExceptionHandler.java** — com @ControllerAdvice tratando:
   - ResourceNotFoundException → HTTP 404
   - CustomerHasOrdersException → HTTP 409
   - InvalidStateException → HTTP 422
   - ConstraintViolationException → HTTP 400
   - Formato padrão de erro: { "error": "tipo", "message": "detalhes", "timestamp": "..." }

10. **Testes unitários** em src/test/java:
    - CustomerServiceTest.java — testa RN-06 (não deletar com pedidos) e RN-07 (validação de estado)
    - OrderServiceTest.java — testa RN-01 (cliente obrigatório), RN-04 (campos obrigatórios), RN-05 (máx 10 itens), RN-08 (cálculo de total_price), RN-09 (renumeração de itens)
    - InvoiceServiceTest.java — testa RN-03 (cálculo de salesTax e shipCharge)

**IMPORTANTE**
- Gere código compilável e completo — sem pseudocódigo ou comentários "// adicione aqui"
- Use Lombok (@Data, @Builder, @RequiredArgsConstructor) para reduzir boilerplate
- Documente cada endpoint com um comentário Javadoc indicando a regra de negócio correspondente
- Para as operações que eram stubs no legado (update_order, delete_order, CRUD de estoque, backlog, stock-list), implemente-as com lógica completa e funcional
- Separe rigorosamente: controllers (HTTP apenas), services (regras de negócio), repositories (acesso a dados)
```

---

### Prompt 3 — Geração do Front-end e Integração Final

#### PROMPT 3: Geração do front-end web e validação da integração completa

```text
Você é um especialista em desenvolvimento front-end moderno. Com base no back-end Spring Boot gerado na etapa anterior (Prompt 2), gere o front-end web completo que substitui a interface TUI (terminal de texto) do sistema legado Informix 4GL.

**CONTEXTO DO SISTEMA**
O sistema original é uma TUI que roda em terminal. O front-end moderno deve ser uma aplicação web responsiva que reproduz todas as funcionalidades, seguindo a mesma hierarquia de módulos: Clientes → Pedidos → Estoque → Relatórios.

**STACK FRONT-END**
- React 18 com TypeScript
- React Query (TanStack Query) para gerenciamento de estado/cache das APIs
- React Hook Form para formulários com validação
- Axios para chamadas HTTP ao back-end (base URL: http://localhost:8080/api)
- CSS puro ou Tailwind CSS para estilização (escolha o mais simples)
- React Router v6 para navegação

**TELAS A GERAR (com código completo)**

**1. Layout principal (App.tsx + Layout.tsx)**
Navegação lateral ou superior com links para: Clientes, Pedidos, Estoque, Relatórios. Cada link leva à tela correspondente.

**2. Módulo Clientes (pasta src/features/customers/)**
- CustomerList.tsx — tabela paginada de clientes com colunas: Nome, Empresa, Cidade, Estado, Telefone. Botões: Novo, Editar, Excluir por linha
- CustomerForm.tsx — formulário de cadastro/edição com todos os campos de custform.per: customer_num (read-only), fname, lname, company, address1, address2, city, state (select preenchido via GET /api/states), zipcode, phone. Validações: fname e lname obrigatórios; state deve ser selecionado da lista; phone com máscara
- CustomerSearch.tsx — componente de busca com filtros por nome, empresa, cidade, estado, CEP

**3. Módulo Pedidos (pasta src/features/orders/)**
- OrderList.tsx — tabela de pedidos do cliente selecionado com colunas: Nº Pedido, Data, PO Number, Instruções de Envio, Total
- OrderForm.tsx — formulário de novo pedido reproduzindo orderform.per:
  * Seção superior: seletor de cliente (busca por nome/empresa, mostra dados completos ao selecionar)
  * Seção meio: data do pedido (padrão = hoje), PO number, instruções de envio
  * Seção inferior: tabela editável de itens com colunas Item Nº, Código Estoque, Fabricante, Descrição (auto-preenchida), Quantidade, Preço Unit (auto-preenchido), Total do item. Máximo 10 linhas (RN-05). Botões Adicionar Item e Remover Item
  * Rodapé: exibe Total com imposto (SUM × 1,10 — RN-02) em tempo real conforme itens são preenchidos
  * Botão de salvar que chama POST /api/orders; ao sucesso, exibe prévia da fatura
- InvoiceView.tsx — componente que exibe a fatura formatada (reproduzindo o layout do r_invoice do legado): cabeçalho da empresa "West Coast Wholesalers, Inc.", dados do cliente, dados do pedido, tabela de itens, subtotal, ship charge (3,5%), sales tax (6,5%), total (RN-03)

**4. Módulo Estoque (pasta src/features/stock/)**
- StockList.tsx — tabela de produtos com colunas: Nº Estoque, Fabricante, Descrição, Preço Unit, Unidade. Botões: Novo, Editar, Excluir
- StockForm.tsx — formulário com campos: stock_num, manu_code (select de manufact), description, unit_price, unit, unit_descr
  Nota: este módulo era inteiramente stub no legado — implemente-o completo

**5. Módulo Relatórios (pasta src/features/reports/)**
- ReportsMenu.tsx — menu com dois relatórios implementados: Etiquetas e Contas a Receber; e dois em construção: Backlog, Lista de Estoque
- LabelsReport.tsx — formulário de filtro (qualquer campo do cliente) + botão gerar. Exibe resultado como lista de etiquetas formatadas (nome, empresa, endereço, cidade/estado/CEP) ou exporta como texto
- AccountsReceivableReport.tsx — exibe tabela de pedidos não pagos agrupados por cliente com totais. Colunas: Cliente, Nº Pedido, Data Pedido, Data Envio, Valor

**6. Componentes compartilhados (pasta src/components/)**
- StateSelect.tsx — componente de select de estados preenchido via GET /api/states
- StockSelector.tsx — modal/popup de seleção de produto (substitui CTRL-B do legado): busca por descrição ou código, lista resultados, retorna stock_num + manu_code + unit_price ao componente pai
- Pagination.tsx — componente genérico de paginação
- ConfirmDialog.tsx — dialog de confirmação para operações de exclusão
- ErrorMessage.tsx — exibição padronizada de erros de API

**7. Serviço de API (pasta src/services/)**
- api.ts — instância do Axios com interceptors para erros
- customerApi.ts — funções: listCustomers(), getCustomer(), createCustomer(), updateCustomer(), deleteCustomer()
- orderApi.ts — funções: listOrdersByCustomer(), getOrder(), createOrder(), updateOrderShipping(), updateOrderPayment(), deleteOrder()
- stockApi.ts — funções: listStocks(), getStock(), createStock(), updateStock(), deleteStock()
- reportApi.ts — funções: generateLabels(), getAccountsReceivable()
- stateApi.ts — função: listStates()

**8. Types TypeScript (src/types/)**
- customer.ts — interfaces CustomerRequest, CustomerResponse, CustomerSearchParams
- order.ts — interfaces OrderRequest, OrderItemRequest, OrderResponse, OrderItemResponse, InvoiceResponse
- stock.ts — interfaces StockRequest, StockResponse
- report.ts — interfaces LabelReportParams, AccountsReceivableRow

**COMPORTAMENTOS IMPORTANTES A IMPLEMENTAR**
- Ao tentar excluir cliente com pedidos, exibir mensagem clara: "Este cliente possui pedidos vinculados e não pode ser excluído" (RN-06)
- Ao digitar código de estado inválido no formulário de cliente, mostrar dropdown de seleção de estados (equivalente ao statehelp() do legado — RN-07)
- Na tela de novo pedido, ao preencher stock_num + manu_code, buscar automaticamente description e unit_price via GET /api/stocks/{num}/{code} e preencher os campos read-only (equivalente ao get_item() do legado — RN-08)
- O campo item_num é renumerado automaticamente no front-end ao adicionar/remover linhas (RN-09)
- Exibir total do pedido em tempo real conforme itens são preenchidos (RN-02)

**ENTREGÁVEIS**
Gere todos os arquivos completos listados acima. Ao final, forneça:
1. Lista de todos os arquivos gerados com seus caminhos
2. Instrução para instalar dependências (npm install)
3. Instrução para executar em desenvolvimento (npm run dev)
4. Tabela de mapeamento: Funcionalidade do legado → Componente/tela moderno equivalente

Certifique-se que o código TypeScript não tenha erros de tipo e que todos os componentes sejam funcionais (não use class components).
```

---

## 7. Passo a Passo de Execução

> ℹ️ **Visão geral do fluxo**  
> Os três prompts são executados em sequência. O resultado de cada um alimenta o próximo. O Prompt 1 produz análise; o Prompt 2 produz o back-end; o Prompt 3 produz o front-end. Não execute o Prompt 2 sem ter o resultado do Prompt 1 disponível no contexto da conversa.

### Passo 1: Prepare o ambiente e abra o projeto

Clone o repositório e certifique-se de estar na branch correta. Abra o IBM Bob no contexto do projeto para que ele possa acessar os arquivos.

```bash
git clone <URL-do-repositorio>
cd 4GL-demo-modernization
git checkout feature/fase-a-cadastros-pedidos
```

Verifique que todos os arquivos estão presentes (ver [Seção 3](#3-estrutura-de-arquivos-do-projeto)). Leia o arquivo `docs/AS-IS.html` para ter contexto do estado atual antes de começar.

---

### Passo 2: Execute o Prompt 1 — Análise do Legado

Copie integralmente o texto do **Prompt 1** ([Seção 6](#prompt-1--análise-do-legado-e-mapeamento-de-entidades)) e cole no IBM Bob. O assistente irá ler todos os arquivos `.4gl` e `.per` do projeto e produzirá o documento de mapeamento técnico com 5 seções: inventário de entidades, inventário de APIs, stubs a implementar, mapa de dependências e riscos.

> ✓ **O que esperar como resultado**  
> Um documento estruturado com tabelas listando: todas as entidades com seus campos mapeados para Java, todos os endpoints REST com verbos HTTP e paths, lista das 9 operações stub, mapa de dependências entre módulos e lista de riscos com sugestões.

**Salve o resultado do Prompt 1.** Você precisará referenciar esse documento ao executar o Prompt 2.

---

### Passo 3: Execute o Prompt 2 — Geração do Back-end

**Na mesma sessão** do assistente (para que o contexto do Prompt 1 esteja disponível), copie e cole o **Prompt 2** ([Seção 6](#prompt-2--geração-do-back-end-java-spring-boot)).

> ⚠️ **Importante: mesma sessão**  
> O Prompt 2 depende da análise produzida pelo Prompt 1. Se você estiver em uma sessão nova, cole primeiro o resultado do Prompt 1 como contexto, depois execute o Prompt 2.

O assistente gerará todos os arquivos do back-end Spring Boot. À medida que os arquivos são gerados:

- Crie a estrutura de diretórios em um novo projeto Maven
- Copie cada arquivo gerado para o caminho indicado
- Após receber todos os arquivos, execute `mvn compile` para verificar se compila sem erros
- Execute `mvn test` para validar os testes unitários

---

### Passo 4: Configure o banco de dados

Antes de executar o back-end, configure um banco PostgreSQL local.

```bash
# Com Docker (mais simples)
docker run -d \
  --name stores-db \
  -e POSTGRES_DB=stores \
  -e POSTGRES_USER=stores_user \
  -e POSTGRES_PASSWORD=stores_pass \
  -p 5432:5432 \
  postgres:15

# Atualize application.yml com as credenciais acima
```

Execute a aplicação Spring Boot. O Flyway aplicará automaticamente o script `V1__init.sql` gerado no Prompt 2 e criará todas as tabelas.

```bash
mvn spring-boot:run
```

Verifique que a aplicação sobe sem erros e que os endpoints respondem:

```bash
curl http://localhost:8080/api/states
# Deve retornar [] (lista vazia — banco sem dados ainda)
```

---

### Passo 5: Execute o Prompt 3 — Geração do Front-end

Com o back-end rodando e funcionando, execute o **Prompt 3** ([Seção 6](#prompt-3--geração-do-front-end-e-integração-final)). O assistente gerará todos os arquivos do front-end React/TypeScript.

- Crie um novo projeto React: `npx create-react-app westcoast-ui --template typescript`
- Copie os arquivos gerados para os caminhos indicados
- Instale as dependências: `npm install`
- Execute em desenvolvimento: `npm run dev`

---

### Passo 6: Validação funcional

Execute os testes de aceitação descritos na [Seção 8](#8-critérios-de-sucesso) para confirmar que todas as funcionalidades estão operando corretamente. Verifique especialmente:

- Todas as regras RN-01 a RN-12 estão funcionando conforme especificado
- As operações que eram stubs no legado (CRUD de estoque, update/delete de pedido) estão implementadas e funcionais
- Os relatórios de Labels e Contas a Receber produzem os mesmos dados que o legado produziria

---

### Passo 7: Ajustes e iterações

Se algum comportamento não corresponder ao legado ou se houver erros de compilação/runtime, descreva o problema no IBM Bob com contexto específico.

> ℹ️ **Exemplo de prompt de correção**  
> *"O endpoint DELETE /api/customers/101 está retornando HTTP 500 quando o cliente tem pedidos. Deveria retornar HTTP 409 Conflict conforme a regra RN-06. O CustomerService.deleteCustomer() atual não está verificando pedidos vinculados antes de excluir. Por favor corrija o CustomerService.java."*

---

### Diagrama de fluxo de execução

| Etapa | Ação | Entrada | Saída | Próximo passo |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Preparar ambiente | Repositório Git | Projeto aberto no IBM Bob | Executar Prompt 1 |
| **2** | **Prompt 1** — Análise | Arquivos `.4gl` e `.per` do projeto | Documento de mapeamento (entidades, APIs, stubs, riscos) | Salvar resultado; executar Prompt 2 |
| **3** | **Prompt 2** — Back-end | Resultado do Prompt 1 no contexto | Código Java/Spring Boot completo (10 arquivos de código + testes) | Compilar; configurar banco; subir aplicação |
| **4** | Configurar banco PostgreSQL | `V1__init.sql` gerado pelo Prompt 2 | Banco pronto com esquema correto | Verificar endpoints com curl |
| **5** | **Prompt 3** — Front-end | Back-end rodando em localhost:8080 | Código React/TypeScript completo (todos os módulos) | Instalar deps; `npm run dev` |
| **6** | Validação funcional | Aplicação completa rodando | Checklist de critérios de sucesso preenchida | Ajustes iterativos se necessário |

---

## 8. Critérios de Sucesso

### Critérios para o Prompt 1 (Análise)

- [ ] O documento gerado lista todas as 7 tabelas do banco `stores` com seus campos mapeados para tipos Java
- [ ] Todos os endpoints implementados no legado estão mapeados (mínimo: 5 para Customer, 4 para Order, 2 para Report)
- [ ] As 9 funções stub estão identificadas com proposta de implementação
- [ ] Todas as 12 regras de negócio (RN-01 a RN-12) estão referenciadas nos endpoints correspondentes
- [ ] Os riscos de modernização incluem: arrays de tamanho fixo, SQL dinâmico, funções de runtime Informix, lógica de negócio no REPORT

### Critérios para o Prompt 2 (Back-end)

- [ ] `mvn compile` executa sem erros de compilação
- [ ] `mvn test` executa com todos os testes passando (mínimo: 3 classes de teste cobrindo RN-01 a RN-09)
- [ ] Todos os endpoints REST estão disponíveis (verificar com `mvn spring-boot:run` e curl)
- [ ] `GET /api/states` retorna lista de estados
- [ ] `POST /api/customers` cria um cliente novo e retorna HTTP 201
- [ ] `DELETE /api/customers/{id}` com cliente que tem pedidos retorna HTTP 409
- [ ] `POST /api/orders` com mais de 10 itens retorna HTTP 400
- [ ] `GET /api/reports/accounts-receivable` retorna apenas pedidos com `paid_date` nulo
- [ ] `GET /api/stocks` (módulo que era stub) retorna lista de produtos
- [ ] Flyway aplica o script `V1__init.sql` sem erros na primeira execução

### Critérios para o Prompt 3 (Front-end)

- [ ] `npm run build` executa sem erros de TypeScript
- [ ] Todas as 5 rotas principais carregam sem erro: Clientes, Pedidos, Estoque, Relatórios, Layout
- [ ] É possível cadastrar um novo cliente preenchendo todos os campos e salvando
- [ ] Ao digitar um código de estado inválido, o seletor de estados aparece automaticamente
- [ ] É possível criar um pedido: selecionar cliente → preencher dados → adicionar itens → salvar
- [ ] O total do pedido é atualizado em tempo real ao adicionar/alterar itens
- [ ] Ao salvar um pedido, a fatura é exibida com cálculos corretos (6,5% tax + 3,5% frete)
- [ ] Ao tentar excluir cliente com pedidos, mensagem de bloqueio é exibida
- [ ] O módulo de estoque (que era stub) está totalmente funcional: listar, criar, editar, excluir
- [ ] Relatório de Contas a Receber exibe apenas pedidos sem data de pagamento

### Critério final — Modernização completa

> ✓ **A modernização está concluída quando:**  
> Todas as funcionalidades do legado (incluindo as que eram stubs) estão implementadas no sistema moderno, todas as 12 regras de negócio estão funcionando conforme especificado, e o sistema roda completamente sem nenhuma dependência do runtime Informix 4GL.

| Funcionalidades implementadas | Regras de negócio | Dependências Informix |
| :--- | :--- | :--- |
| **21 funcionalidades** no sistema moderno (12 implementadas no legado + 9 stubs implementados) | Todas as **12 regras** (RN-01 a RN-12) cobertas por código e testes | **Zero dependências** do runtime legado (`fgl_drawbox`, `arr_curr`, `SQLCA`, etc.) |

---

## 9. Glossário Técnico 4GL

> ℹ️ **Para quem**  
> Esta seção é para desenvolvedores sem experiência em Informix 4GL que precisam entender o que os arquivos-fonte fazem ao lê-los durante a modernização.

### 4GL (Fourth Generation Language)
Linguagem de quarta geração — família de linguagens de programação criadas nos anos 1980 com foco em produtividade para aplicações de banco de dados. O Informix 4GL da IBM permite escrever menus, formulários de tela e consultas SQL em um único arquivo de código-fonte. É uma linguagem compilada que roda em terminal de texto.

### TUI (Text User Interface)
Interface de usuário baseada em texto puro — sem janelas, sem mouse, sem gráficos. O usuário navega por menus usando as teclas de seta, Enter e comandos de teclado. Toda a interação acontece em um terminal de texto (similar a um console de linha de comando, mas com telas estruturadas).

### MENU / COMMAND (4GL)
Bloco de código que define um menu na tela. Cada `COMMAND "Nome"` é uma opção do menu. O usuário seleciona a opção e o bloco de código correspondente é executado. Equivale a uma página com botões de ação no front-end moderno.

### FORM / .per (screen form)
Arquivo de definição de formulário de tela. Os arquivos `.per` descrevem o layout visual da tela (onde cada campo aparece), quais tabelas do banco estão vinculadas e as regras de cada campo (somente leitura, obrigatório, máscara de entrada, etc.). Equivale a um componente de formulário no React.

### INPUT BY NAME
Instrução 4GL que exibe um formulário na tela e aguarda o usuário preencher os campos. Vincula automaticamente os campos do formulário a variáveis 4GL pelo nome. Equivale a um formulário controlado (*controlled form*) no React.

### INPUT ARRAY
Variante do INPUT que permite ao usuário preencher múltiplas linhas de dados em um array. Usado em `d4_orders.4gl` para a entrada de itens do pedido (até 10 linhas). Equivale a uma tabela editável (*editable grid*) no front-end.

### CONSTRUCT
Instrução especial do 4GL que transforma um formulário em modo "query-by-example": o usuário preenche os campos com critérios de busca (ex: `"S%"` no campo de cidade para buscar cidades que começam com S) e o 4GL gera automaticamente a cláusula `WHERE` do SQL correspondente. Poderoso, mas gera SQL dinâmico sem sanitização (risco de SQL injection).

### SCROLL CURSOR / FETCH NEXT / FETCH PREVIOUS
Mecanismo de navegação em resultados de consultas. Um `SCROLL CURSOR` permite navegar para frente e para trás em um conjunto de resultados linha a linha. `FETCH NEXT` = próximo registro; `FETCH PREVIOUS` = anterior; `FETCH FIRST` = primeiro; `FETCH LAST` = último. Equivale a paginação com navegação no front-end.

### PREPARE / EXECUTE
Mecanismo de SQL dinâmico: a string SQL é montada em tempo de execução (concatenando variáveis) e depois "preparada" (parsed pelo banco) para execução posterior. Equivale ao SQL dinâmico via JDBC `PreparedStatement`, mas sem os benefícios de parametrização segura.

### GLOBALS
Declaração de variáveis compartilhadas entre todos os módulos do programa. Em 4GL, não existe passagem de parâmetros em alguns contextos — os módulos se comunicam alterando variáveis globais. É o equivalente ao "estado global" em aplicações modernas (como um store do Redux), mas sem controle de imutabilidade.

### REPORT / START REPORT / OUTPUT TO REPORT / FINISH REPORT
Bloco especial do 4GL para geração de relatórios formatados. `START REPORT` inicia a coleta de dados; `OUTPUT TO REPORT` envia cada linha; `FINISH REPORT` fecha e gera a saída. O destino pode ser a tela (*screen*), um arquivo ou a impressora. Contém seções como `PAGE HEADER`, `BEFORE GROUP OF`, `ON EVERY ROW`, `AFTER GROUP OF`. Equivale a um template de relatório no JasperReports ou a um documento PDF gerado programaticamente.

### RECORD LIKE tabela.*
Declaração de variável cujo tipo é "igual ao de todas as colunas de uma tabela". Ex: `DEFINE p_customer RECORD LIKE customer.*` cria uma variável com todos os campos da tabela customer com seus tipos exatos. Facilita sincronização com o banco mas cria acoplamento forte ao schema.

### SERIAL
Tipo de dado do Informix para colunas com auto-incremento (similar ao SERIAL do PostgreSQL ou AUTO_INCREMENT do MySQL). `SERIAL(101)` significa que o contador começa em 101. O último valor gerado é acessado via `SQLCA.SQLERRD[2]` após um INSERT.

### SQLCA.SQLERRD[2]
Variável de sistema do Informix que contém o último valor gerado por uma coluna SERIAL após um INSERT. É a forma do 4GL de recuperar o ID recém-criado. Equivale ao `RETURNING id` no PostgreSQL ou `getGeneratedKeys()` no JDBC.

### int_flag
Variável global implícita do runtime 4GL. É definida como `TRUE` quando o usuário pressiona a tecla de interrupção (geralmente ESC ou CTRL-C) durante um `INPUT` ou `CONSTRUCT`. O código verifica `IF int_flag THEN` para saber se o usuário cancelou a operação. Equivale ao "cancelamento" de um formulário no front-end.

### DEFER INTERRUPT
Instrução que configura a aplicação para não abortar imediatamente ao receber uma interrupção do usuário, mas sim definir `int_flag = TRUE` para tratamento controlado pelo código. Sem isso, o usuário poderia encerrar o programa abruptamente no meio de uma transação.

### fgl_drawbox() / set_count() / arr_curr() / scr_line()
Funções nativas do runtime Informix 4GL: `fgl_drawbox()` desenha uma caixa na tela; `set_count()` define quantas linhas visíveis um array de tela tem; `arr_curr()` retorna a posição atual no array de dados; `scr_line()` retorna a linha atual na tela. Não existem equivalentes diretos em ambientes modernos — são substituídas pela lógica de UI do front-end.

### BEGIN WORK / COMMIT WORK / ROLLBACK WORK
Controle de transação do banco de dados. `BEGIN WORK` inicia uma transação; `COMMIT WORK` confirma; `ROLLBACK WORK` desfaz. Equivale a `@Transactional` no Spring Boot, que gerencia automaticamente o contexto de transação.

### WHENEVER ERROR CONTINUE / WHENEVER ERROR STOP
Controla como o 4GL reage a erros SQL. `CONTINUE` permite que o código verifique o erro manualmente (via `status` ou `sqlca.sqlcode`) ao invés de abortar. `STOP` (default) encerra o programa se ocorrer qualquer erro SQL. Equivale ao tratamento de exceptions (try/catch) no Java.

### DISPLAY BY NAME / DISPLAY AT
`DISPLAY BY NAME variavel` exibe o valor de uma variável no campo de mesmo nome do formulário ativo. `DISPLAY valor AT linha,coluna` exibe texto em uma posição específica da tela (linha, coluna). Não têm equivalente direto — no front-end, o estado do componente React é atualizado e o React re-renderiza automaticamente.

### OPEN WINDOW / CLOSE WINDOW
Cria um subpainel (janela overlay) sobre a tela atual. Usado para popups de seleção (como a janela de seleção de estados e de estoque). Equivale a um componente Modal ou Dialog no front-end moderno.

### PICTURE "###-###-####"
Atributo de máscara de entrada em formulários 4GL. `#` = dígito, `X` = qualquer caractere. Equivale ao atributo `pattern` em inputs HTML ou a bibliotecas de máscara como `react-input-mask`.

### NOENTRY
Atributo de campo em formulários `.per` que torna o campo somente leitura — o cursor não entra nele durante o `INPUT`. Equivale ao atributo `readOnly` ou `disabled` em inputs HTML.

### UPSHIFT
Atributo de campo que converte automaticamente o texto digitado para maiúsculas. Equivale a `text-transform: uppercase` no CSS combinado com `onChange={e => setValue(e.target.value.toUpperCase())}` no React.

### formonly.campo
Campo de formulário que não está vinculado a nenhuma coluna do banco de dados — existe apenas para exibição ou entrada temporária. No `orderform.per`, o campo `t_price` (total do pedido) é `formonly` porque é calculado em memória, não armazenado diretamente.

### SCREEN RECORD nome[n](...)
Declaração na seção INSTRUCTIONS do `.per` que agrupa campos em um array de n linhas visíveis na tela. No `orderform.per`, `s_items[4]` significa que a tela mostra 4 linhas de itens por vez, mas o array interno (`p_items[10]`) pode ter até 10 linhas. O usuário faz scroll para ver linhas além da 4ª.

### STUB (função stub)
Uma função que existe no código mas não está implementada — contém apenas um corpo vazio ou uma mensagem de erro. No projeto, 9 funções são stubs que mostram "This option has not been implemented". A modernização deve implementá-las com lógica completa.

---

Documento de Modernização — 4GL-demo-modernization | Projeto West Coast Wholesalers, Inc.  
*Made with IBM Bob*
