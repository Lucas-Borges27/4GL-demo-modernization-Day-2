# AS-IS — d4: Informix 4GL Demo Application

**Banco:** `stores` | **Ponto de entrada:** `src/d4_main.4gl` | **Plataforma:** Informix 4GL / ISQL terminal TUI

## Índice

1. [Visão Geral](#1-visão-geral)
2. [Arquitetura](#2-arquitetura)
3. [Inventário de Arquivos](#3-inventário-de-arquivos)
4. [Navegação (Menus)](#4-navegação-menus)
5. [Modelo de Dados](#5-modelo-de-dados)
6. [Fluxo do Pedido](#6-fluxo-do-pedido)
7. [Regras de Negócio](#7-regras-de-negócio)
8. [Débitos Técnicos](#8-débitos-técnicos)

---

## 1. Visão Geral

Aplicação de demonstração do Informix 4GL. Gerencia clientes, pedidos, itens de pedido e estoque no banco relacional **stores**. Opera em terminal de texto (TUI) via menus hierárquicos com forms de tela cheia. Usuários-alvo: operadores de balcão / atacado (West Coast Wholesalers, Inc.).

| Funcionalidade | Módulo | Status |
|---|---|---|
| Manutenção de clientes (CRUD completo) | d4_cust.4gl | Implementado |
| Consulta de cliente com browse scroll cursor | d4_cust.4gl | Implementado |
| Inclusão de pedido com array de itens | d4_orders.4gl | Implementado |
| Consulta de pedido por cliente | d4_orders.4gl | Implementado |
| Geração de fatura (invoice) em tela/arquivo/impressora | d4_orders.4gl | Implementado |
| Relatório de etiquetas postais | d4_report.4gl | Implementado |
| Relatório de contas a receber (AR) | d4_report.4gl | Implementado |
| Configuração de destino de relatórios (file/printer/screen) | d4_report.4gl | Implementado |
| Demo de código-fonte interativo (showhelp) | d4_demo.4gl | Implementado |
| Shell escape (comando !) | d4_main.4gl | Implementado |
| Atualização de pedido (ship/payment) | d4_orders.4gl | Stub |
| Exclusão de pedido | d4_orders.4gl | Stub |
| Inclusão de estoque | d4_stock.4gl | Stub |
| Consulta de estoque | d4_stock.4gl | Stub |
| Atualização de estoque | d4_stock.4gl | Stub |
| Exclusão de estoque | d4_stock.4gl | Stub |
| Relatório de backlog | d4_report.4gl | Stub |
| Relatório de lista de estoque | d4_report.4gl | Stub |

---

## 2. Arquitetura

```mermaid
flowchart LR
  subgraph TRM["Terminal"]
    T1["Usuario TUI"]
  end
  subgraph FRM["Telas .per"]
    F1["custform.per"]
    F2["orderform.per"]
  end
  subgraph MOD["Modulos 4GL"]
    M1["d4_main.4gl"]
    M2["d4_cust.4gl"]
    M3["d4_orders.4gl"]
    M4["d4_stock.4gl"]
    M5["d4_report.4gl"]
    M6["d4_demo.4gl"]
    M7["d4_globals.4gl"]
    M8["mkstore4.4gl"]
  end
  subgraph DB["Banco stores"]
    D1["customer"]
    D2["orders"]
    D3["items"]
    D4["stock"]
    D5["manufact"]
    D6["state"]
  end
  T1 -->|"navegacao"| M1
  M1 -->|"chama"| M2
  M1 -->|"chama"| M3
  M1 -->|"chama"| M4
  M1 -->|"chama"| M5
  M1 -->|"chama"| M6
  M7 -->|"globals"| M1
  M7 -->|"globals"| M2
  M7 -->|"globals"| M3
  M7 -->|"globals"| M4
  M7 -->|"globals"| M5
  M2 -->|"OPEN FORM"| F1
  M3 -->|"OPEN FORM"| F2
  M5 -->|"OPEN FORM"| F1
  F1 -->|"renderiza"| T1
  F2 -->|"renderiza"| T1
  M2 -->|"SELECT INSERT UPDATE DELETE"| D1
  M3 -->|"INSERT SELECT"| D2
  M3 -->|"INSERT SELECT"| D3
  M3 -->|"SELECT"| D4
  M5 -->|"SELECT"| D1
  M5 -->|"SELECT"| D2
  M5 -->|"SELECT"| D3
  M1 -->|"SELECT"| D4
  M1 -->|"SELECT"| D5
  M1 -->|"SELECT"| D6
  M8 -->|"CREATE TABLE"| D1
  M8 -->|"CREATE TABLE"| D2
  M8 -->|"CREATE TABLE"| D3
  M8 -->|"CREATE TABLE"| D4
  M8 -->|"CREATE TABLE"| D5
  M8 -->|"CREATE TABLE"| D6
```

---

## 3. Inventário de Arquivos

### Módulos .4gl

| Arquivo | Responsabilidade | Funções Principais | Dependências |
|---|---|---|---|
| `d4_main.4gl` | Ponto de entrada. Menu MAIN. Inicializa arrays p_state e p_stock na memória. | MAIN, bang(), mess(), ring_menu(), unring_menu(), clear_menu(), get_states(), get_stocks() | d4_globals.4gl; tabelas state, stock, manufact |
| `d4_globals.4gl` | Define DATABASE stores e todas as variáveis globais: p_customer, p_orders, p_items[10], p_stock[30], p_state[50], state_cnt, stock_cnt, print_option. | — (somente GLOBALS) | DATABASE stores |
| `d4_cust.4gl` | CRUD completo de clientes. Browse com SCROLL CURSOR dinâmico via CONSTRUCT. | customer(), add_customer(), input_cust(), query_customer(), update_customer(), delete_customer(), customer_help(), statehelp() | d4_globals.4gl; custform.per; tabelas customer, state |
| `d4_orders.4gl` | Inclusão e consulta de pedidos com input array de itens. Relatório de fatura. update_order() e delete_order() são stubs. | orders(), add_order(), update_order()\*, delete_order()\*, order_total(), item_total(), renum_items(), insert_items(), get_stock(), get_order(), get_item(), invoice(), r_invoice() | d4_globals.4gl; orderform.per, custform.per; tabelas orders, items, stock, manufact, customer |
| `d4_stock.4gl` | Menu STOCK — todas as quatro operações são stubs sem implementação. | stock(), add_stock()\*, query_stock()\*, update_stock()\*, delete_stock()\* | d4_globals.4gl |
| `d4_report.4gl` | Relatórios Labels e AR implementados. print_backlog() e print_stock() são stubs. Configuração de saída (file/printer/screen). | reports(), print_labels(), labels_report(), print_ar(), ar_report(), update_options(), print_backlog()\*, print_stock()\* | d4_globals.4gl; custform.per; tabelas customer, orders, items |
| `d4_demo.4gl` | Menu DEMO — exibe trechos de código-fonte da aplicação via showhelp() (runtime 4GL). | demo() | showhelp() runtime; arquivo de help helpdemo |
| `mkstore4.4gl` | Utilitário de setup/teardown. Cria ou remove o banco stores e todas as tabelas e índices. Aceita argumento -c (create) ou -d (drop). | MAIN | Linha de comando: -c / -d [dbname] [dbstring] |

### Forms .per

| Arquivo | Título | Tabelas | Campos Notáveis | Usado em |
|---|---|---|---|---|
| `custform.per` | Customer Form | customer | customer_num (NOENTRY), phone (PICTURE ###-###-#### XXXXX), state (UPSHIFT) | d4_cust.4gl, d4_orders.4gl (janela popup), d4_report.4gl |
| `orderform.per` | ORDER FORM | customer, orders, items, stock | SCREEN RECORD s_items[4] (4 linhas de itens), t_price (formonly MONEY), item_num / description / unit_price (NOENTRY), order_date (DEFAULT=TODAY) | d4_orders.4gl |

\* = função stub — corpo contém apenas ERROR "This option has not been implemented".

---

## 4. Navegação (Menus)

```mermaid
flowchart TD
  MAIN{MAIN}

  MAIN --> MCUST{CUSTOMER}
  MAIN --> MORD{ORDERS}
  MAIN --> MSTK{STOCK}
  MAIN --> MREP{REPORTS}
  MAIN --> MDEMO[DEMO]
  MAIN --> MSHELL[shell escape]
  MAIN -->|"Exit"| XPROG([Exit Program])

  MCUST --> CA[One-add]
  MCUST --> CB[Many-add]
  MCUST --> CC[Find-cust]
  CC --> BROWSE{BROWSE}
  BROWSE --> BN[Next]
  BROWSE --> BP[Previous]
  BROWSE --> BF[First]
  BROWSE --> BL[Last]
  BROWSE --> BS[Select]
  BROWSE -.->|"Quit"| MCUST
  MCUST --> CD[Update-cust]
  MCUST --> CE[Delete-cust]
  MCUST -.->|"Exit"| MAIN

  MORD --> OA[Add-order]
  MORD --> OSTUB[STUB_ORDERS]:::stub
  MORD --> OC[Find-order]
  MORD -.->|"Exit"| MAIN

  MSTK --> SSTUB[STUB_STOCK]:::stub
  MSTK -.->|"Exit"| MAIN

  MREP --> RL[Labels]
  MREP --> RA[Accounts-receivable]
  MREP --> RSTUB[STUB_REPORTS]:::stub
  MREP --> ROPT{Options}
  MREP -.->|"Exit"| MAIN
  ROPT --> OF[File]
  ROPT --> OP[Printer]
  ROPT --> OS[Screen]
  ROPT -.->|"Exit"| MREP

  MDEMO -.->|"Exit"| MAIN

  classDef stub fill:#3d1a0a,stroke:#f97316,color:#fbd5b2
```

Losangos = menus 4GL. Retângulos = ações. Laranja = nó STUB agrupado (Update-order + Delete-order; Add/Find/Update/Delete-stock; Backlog + Stock-list). Setas tracejadas = Exit.

---

## 5. Modelo de Dados

```mermaid
erDiagram
  customer {
    int customer_num PK
    string fname
    string lname
    string company
    string address1
    string city
    string state
    string zipcode
    string phone
  }
  orders {
    int order_num PK
    date order_date
    int customer_num FK
    string ship_instruct
    string po_num
    date ship_date
    date paid_date
  }
  items {
    int item_num PK
    int order_num FK
    int stock_num FK
    string manu_code FK
    int quantity
    decimal total_price
  }
  stock {
    int stock_num PK
    string manu_code PK
    string description
    decimal unit_price
    string unit_descr
  }
  manufact {
    string manu_code PK
    string manu_name
  }
  state {
    string code PK
    string sname
  }
  customer ||--o{ orders : "coloca"
  orders ||--|{ items : "contem"
  stock ||--o{ items : "compoe"
  manufact ||--o{ stock : "fabrica"
  state ||--o{ customer : "localiza"
```

---

## 6. Fluxo do Pedido

Sequência transacional de `add_order()` em `d4_orders.4gl`.

1. **Localizar cliente** — `add_order()` → `query_customer(2)`
   Busca cliente existente via CONSTRUCT dinâmico + SCROLL CURSOR. Se nenhum cliente existir, abre janela popup para cadastrar um novo (add_customer).
2. **Dados do pedido** — `INPUT BY NAME p_orders.*`
   Operador informa: order_date (default TODAY), po_num e ship_instruct. Interrupção aborta e retorna sem gravar.
3. **Input de itens** — `INPUT ARRAY p_items FROM s_items.*`
   Array de até 10 itens exibido em 4 linhas. Operador digita stock_num + manu_code ou pressiona CTRL-B para abrir janela de seleção de estoque (get_stock). Após cada item: get_item() busca descrição e preço; item_total() calcula subtotal; order_total() atualiza total corrente (subtotal \* 1.1).
4. **Transação SQL** — `BEGIN WORK … COMMIT WORK`
   INSERT INTO orders → captura order_num via SQLCA.SQLERRD[2] → chama insert_items() que faz INSERT INTO items para cada linha com quantity != 0. Em caso de erro: ROLLBACK WORK e retorno.
5. **Geração de fatura** — `invoice()` → `r_invoice()`
   Relatório REPORT com JOIN entre orders, items, stock, manufact. Destino controlado por print_option: screen (s), arquivo inv&lt;N&gt;.out (f) ou impressora (p). Aplica 6.5% de sales_tax e 3.5% de ship_charge sobre o subtotal.

---

## 7. Regras de Negócio

### RN-01 — Cliente obrigatório para pedido
Um pedido só pode ser criado se houver um cliente associado. Se query_customer retornar falso/null, o fluxo oferece cadastro inline antes de prosseguir.
*Origem:* `d4_orders.4gl` → `add_order()`

### RN-02 — Total do pedido inclui imposto e frete (10%)
O total exibido em tela (campo t_price) é calculado como: SUM(total_price) \* 1.1. Os 10% cobrem antecipadamente tax + shipping para fins de exibição em tempo real.
*Origem:* `d4_orders.4gl` → `order_total()`

### RN-03 — Sales tax 6.5% + Ship charge 3.5% na fatura
Na impressão da fatura, sales_tax = 0.065 \* subtotal e ship_charge = 0.035 \* subtotal. Total final = subtotal + ship_charge + sales_tax.
*Origem:* `d4_orders.4gl` → `r_invoice()` AFTER GROUP OF order_num

### RN-04 — Pedido exige stock_num, manu_code e quantity válidos
Se qualquer um dos três campos estiver nulo após AFTER FIELD quantity, a aplicação emite erro e redireciona o cursor para stock_num sem salvar o item.
*Origem:* `d4_orders.4gl` → `add_order()` AFTER FIELD quantity

### RN-05 — Máximo de 10 itens por pedido
O array p_items tem tamanho fixo de 10. No get_order(), se o cursor retornar mais de 10 registros de items, a exibição é truncada e um aviso é emitido.
*Origem:* `d4_globals.4gl` (ARRAY[10]) e `d4_orders.4gl` → `get_order()`

### RN-06 — Cliente com pedidos não pode ser excluído
Antes de DELETE FROM customer, conta registros em orders WHERE customer_num = X. Se COUNT > 0, a exclusão é bloqueada com mensagem de erro.
*Origem:* `d4_cust.4gl` → `delete_customer()`

### RN-07 — Estado do cliente validado contra tabela state
AFTER FIELD state, chama statehelp(). Se o código informado não existir em state, abre janela com lista de estados para seleção. O código escolhido substitui o valor digitado.
*Origem:* `d4_cust.4gl` → `statehelp()`

### RN-08 — total_price do item = quantity \* unit_price
Calculado imediatamente após a saída do campo quantity e gravado no array p_items antes do INSERT. Não é recalculado posteriormente.
*Origem:* `d4_orders.4gl` → `item_total()`

### RN-09 — item_num é renumerado sequencialmente após insert/delete de linha
Sempre que uma linha é inserida ou removida do array de itens, renum_items() reescreve item_num = k para cada posição a partir da corrente.
*Origem:* `d4_orders.4gl` → `renum_items()`, AFTER INSERT, DELETE

### RN-10 — Relatório de AR filtra apenas pedidos não pagos
O cursor ar_list usa WHERE paid_date IS NULL, listando somente faturas em aberto agrupadas por cliente e por pedido.
*Origem:* `d4_report.4gl` → `print_ar()`

### RN-11 — Máximo de 50 estados em memória
O array p_state suporta até 50 registros. get_states() encerra o FOREACH se state_cnt ultrapassar 50.
*Origem:* `d4_globals.4gl` (ARRAY[50]) e `d4_main.4gl` → `get_states()`

### RN-12 — Máximo de 30 itens de estoque em memória
O array p_stock suporta até 30 registros. get_stocks() encerra o FOREACH se stock_cnt ultrapassar 30.
*Origem:* `d4_globals.4gl` (ARRAY[30]) e `d4_main.4gl` → `get_stocks()`

---

## 8. Débitos Técnicos

### Funções Stub (não implementadas)

- `update_order()` — d4_orders.4gl: atualização de dados de envio e pagamento ausente.
- `delete_order()` — d4_orders.4gl: exclusão de pedido ausente.
- `add_stock()`, `query_stock()`, `update_stock()`, `delete_stock()` — d4_stock.4gl: módulo de estoque inteiramente sem implementação.
- `print_backlog()` — d4_report.4gl: relatório de backlog ausente.
- `print_stock()` — d4_report.4gl: relatório de lista de estoque ausente.

### Variáveis Globais Compartilhadas

- `p_customer`, `p_orders`, `p_items[10]`, `p_stock[30]`, `p_state[50]`, `print_option`, `state_cnt`, `stock_cnt` — todas em d4_globals.4gl. Estado mutable compartilhado entre todos os módulos dificulta testes unitários e paralelismo.
- `int_flag` — variável global de runtime 4GL (flag de interrupção) usada como mecanismo de controle de fluxo em todos os módulos. Não declarada no fonte mas implícita em toda instrução INPUT/CONSTRUCT.
- Arrays p_stock e p_state são carregados inteiramente na memória no MAIN e nunca recarregados. Dados novos inseridos na sessão não são refletidos até reinicialização.

### SQL Dinâmico

- `query_customer()` em d4_cust.4gl: monta `query_text` concatenando o resultado de CONSTRUCT em CHAR(500). Preparado via `PREPARE statement_1 FROM query_text`. Risco de injeção SQL — a string não é sanitizada antes do PREPARE.
- `print_labels()` em d4_report.4gl: monta `query_text` de forma idêntica via CONSTRUCT BY NAME. Mesmo risco de injeção.
- `mkstore4.4gl`: recebe string de criação de banco via argumento de linha de comando (`arg_val(3)`), executa via PREPARE/EXECUTE sem validação além de verificar o tamanho (560 bytes). Input externo sem sanitização completa.

### Forms Não Encontrados em Disco

- `state_list` — referenciado em d4_cust.4gl → statehelp() como `OPEN WINDOW w_state WITH FORM "state_list"`. Nenhum arquivo `forms/state_list.per` existe no workspace.
- `stock_sel` — referenciado em d4_orders.4gl → get_stock() como `OPEN WINDOW stock_w WITH FORM "stock_sel"`. Nenhum arquivo `forms/stock_sel.per` existe no workspace.
- Ausência desses forms causa erro de runtime ao tentar selecionar estado no cadastro de cliente e ao pressionar CTRL-B para selecionar estoque no input de itens do pedido.

### Riscos de Segurança

- **Shell escape irrestrito:** `bang()` em d4_main.4gl executa `RUN cmd` onde `cmd` é qualquer string digitada pelo operador. Qualquer usuário com acesso ao terminal pode executar comandos arbitrários do SO com as permissões do processo 4GL.
- **SQL injection via CONSTRUCT:** o operador pode injetar SQL arbitrário através dos campos de query-by-example em `query_customer()` e `print_labels()`.
- **Credenciais de banco implícitas:** a conexão ao banco stores é estabelecida via `DATABASE stores` sem autenticação explícita no código — depende de confiança do ambiente (autenticação do SO). Sem controle de acesso por perfil de usuário na aplicação.
- **Saídas em arquivo sem sanitização de path:** `invoice()` grava em `inv<N>.out` e `print_labels()` aceita nome de arquivo digitado pelo operador sem validação de path traversal.

### Riscos de Modernização

- **Arrays de tamanho fixo:** p_items[10], p_stock[30] e p_state[50] são limites hard-coded. Um banco com mais de 30 produtos ou 50 estados não funcionará corretamente sem recompilação.
- **Lógica de negócio no REPORT:** cálculos de sales_tax (6.5%) e ship_charge (3.5%) estão embutidos no bloco REPORT r_invoice. Extração para camada de serviço requer refatoração.
- **Dependência de runtime Informix:** o uso de funções nativas como `fgl_drawbox()`, `set_count()`, `arr_curr()`, `scr_line()`, `showhelp()`, `SQLCA.SQLERRD[2]` e o mecanismo de DEFER INTERRUPT/int_flag são específicos do runtime Informix 4GL e não possuem equivalente direto em ambientes modernos.
- **Ausência de camada de API:** toda a lógica de acesso a dados está embutida diretamente nas funções de UI. Não há separação entre apresentação, lógica de negócio e persistência.
- **Código de UI na lógica de negócio:** funções como `add_order()` misturam SQL transacional, manipulação de tela (DISPLAY, MESSAGE, CLEAR FORM) e regras de negócio, tornando a extração incremental complexa.
- **Arquivo helpdemo não encontrado:** o arquivo de help referenciado em `OPTIONS HELP FILE "helpdemo"` (d4_main.4gl) não está no workspace. Necessário para a execução completa do módulo DEMO.

---

*Made with IBM Bob*
