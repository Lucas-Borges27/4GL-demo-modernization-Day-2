# Informix stores — modernização 4GL → Node.js

API REST (Node.js + TypeScript + Express) e telas web (HTML/CSS/JS puro) que substituem o sistema legado Informix 4GL `d4` sobre o banco `stores`. O acesso ao banco é feito **somente via DRDA com `ibm_db`**. Os erros seguem o **RFC 9457** (`application/problem+json`).

## Variáveis de ambiente

Copie `.env.example` para `.env` (já listado no `.gitignore`) e preencha:

| Variável | Descrição |
|---|---|
| `INFORMIX_HOST` | Host do servidor Informix |
| `INFORMIX_PORT` | Porta DRDA |
| `INFORMIX_DATABASE` | Banco (`stores`) |
| `INFORMIX_USER` | Usuário |
| `INFORMIX_PASSWORD` | Senha |
| `PORT` | Porta HTTP da aplicação (padrão 3000) |

Não há credenciais no código. Se alguma variável do banco faltar, a conexão falha com mensagem explícita.

## Como rodar

```bash
cd source/node
npm install
npm run build
npm start
```

## Como testar

```bash
npm test
```

Os testes (Jest + supertest, `tests/api.test.ts` e `tests/extra.test.ts`) rodam contra o **banco Informix real**; cada teste cria e remove só os próprios dados e nenhum depende de contagens globais. Se o banco estiver inacessível, a suíte falha de imediato com `BANCO INFORMIX INACESSIVEL`. Não há mocks (nenhum teste `[MOCK]`): todos os recursos usados existem no banco.

## Acesso

| Recurso | URL |
|---|---|
| Menu MAIN | http://localhost:3000/ |
| Customer Form (`custform.per`) | http://localhost:3000/customer.html |
| Order Form (`orderform.per`) | http://localhost:3000/orders.html |
| Stock (menu `STOCK`, `d4_stock.4gl`) | http://localhost:3000/stock.html |
| Reports (menu `REPORTS`, `d4_report.4gl`) | http://localhost:3000/reports.html |
| Swagger | http://localhost:3000/swagger |

Na tela de clientes, **One-add** inclui, **Many-add** repete a inclusão até **Done**, **Find-cust** abre o modo de consulta por exemplo (use `*` e `?` como curingas) e **Run query** executa; depois **First/Previous/Next/Last** navegam um cliente por vez e **Update-cust** / **Delete-cust** atuam no cliente exibido. Na tela de pedidos, **Add-order** grava o pedido e mostra a fatura; **Find-order** lista os pedidos do cliente informado, com **First/Previous/Next/Last**; com um pedido exibido, **Update-order** grava envio e pagamento e **Delete-order** exclui o pedido. Em **Stock** há Add/Find/Update/Delete-stock com First/Previous/Next/Last. Em **Reports** há Labels, Accounts-receivable, Backlog e Stock-list (botão Print usa a impressão do navegador). Nenhum botão fica desabilitado.

## Endpoints (`/api`)

| Método e rota | Origem 4GL |
|---|---|
| `GET /customers` (filtros por campo, `page`, `size`) | `d4_cust.4gl` `query_customer` |
| `POST /customers` | `input_cust` |
| `GET /customers/:id` | `query_customer` |
| `PUT /customers/:id` | `update_customer` |
| `DELETE /customers/:id` | `delete_customer` |
| `GET /orders` (`customerNum`, `page`, `size`) | `d4_orders.4gl` `get_order` |
| `POST /orders` | `add_order` |
| `GET /orders/:id` | `get_order` / `item_list` |
| `GET /orders/:id/invoice` | `invoice` / `r_invoice` |
| `PATCH /orders/:id` | `update_order` (stub no 4GL) |
| `DELETE /orders/:id` | `delete_order` (stub no 4GL) |
| `GET /states` | `get_states` / `statehelp` |
| `GET /manufacturers` | tabela `manufact` (apoio ao Add-stock) |
| `POST /stock`, `PUT /stock/:stockNum/:manuCode`, `DELETE /stock/:stockNum/:manuCode` | `add_stock`, `update_stock`, `delete_stock` (stubs no 4GL) |
| `GET /reports/labels` | `d4_report.4gl` `print_labels` / `labels_report` |
| `GET /reports/accounts-receivable` | `print_ar` / `ar_report` |
| `GET /reports/backlog` | `print_backlog` (stub no 4GL) |
| `GET /reports/stock-list` | `print_stock` (stub no 4GL) |
| `GET /stock`, `GET /stock/:stockNum/:manuCode` | `get_stocks`, `get_stock`, `get_item` |

## Regras de negócio

| ID | Regra | Origem 4GL |
|---|---|---|
| RN-01 | Cliente inexistente no pedido → 404 | `d4_orders.4gl:32-51` |
| RN-02 | Prévia = soma dos itens × 1.10 | `d4_orders.4gl:156-169` |
| RN-03 | Fatura: frete 0.035 e imposto 0.065 sobre o subtotal | `d4_orders.4gl:451-474` |
| RN-04 | `stockNum`, `manuCode`, `quantity` obrigatórios → 400 | `d4_orders.4gl:92-102` |
| RN-05 | Máximo de 10 itens → 422 | `d4_globals.4gl:12`, `d4_orders.4gl:268-272` |
| RN-06 | Excluir cliente com pedidos → 409 | `d4_cust.4gl:221-228` |
| RN-07 | Estado inexistente em `state` → 422; sempre em maiúsculas | `d4_cust.4gl:260-283`, `custform.per` |
| RN-08 | `totalPrice = quantity × unitPrice` (de `stock`) | `d4_orders.4gl:173-180` |
| RN-09 | `itemNum` a partir de 1; itens com `quantity` 0 ignorados | `d4_orders.4gl:183-213` |

Pedido e itens são gravados na mesma conexão e transação; o `order_num` vem de `DBINFO('sqlca.sqlerrd1')` (equivalente a `SQLCA.SQLERRD[2]`); qualquer erro faz rollback. Recurso não encontrado → 404. Os valores fixos do legado (1.10, 0.035, 0.065, 10 itens) ficam centralizados em `src/config.ts`.

## Regras novas (as opções eram stubs no 4GL: "This option has not been implemented")

Estas regras **não existem no código 4GL**; foram definidas aqui para dar comportamento às opções. Estão comentadas no código como "REGRA NOVA".

| Opção | Regra |
|---|---|
| Update-order | Altera só `shipInstruct`, `backlog` (`y`/`n`), `shipDate`, `shipWeight`, `shipCharge`, `paidDate`; campo ausente não muda, `null` limpa; corpo vazio ou valor inválido → 400; inexistente → 404 |
| Delete-order | Remove itens e pedido na mesma transação; inexistente → 404 |
| Add-stock | `stockNum`, `manuCode`, `unitPrice` obrigatórios → 400; fabricante inexistente em `manufact` → 422; chave duplicada → 409; `manuCode` em maiúsculas |
| Update-stock | Chave não muda; inexistente → 404 |
| Delete-stock | Item usado em `items` → 409 (análogo a RN-06); inexistente → 404 |
| Backlog | Pedidos com `backlog` = `y` em qualquer caixa (o banco tem `n` e `N`) |
| Stock-list | Itens de estoque com fabricante e preço, com filtros opcionais |

Labels e Accounts-receivable seguem o 4GL: etiquetas por `zipcode` com `address2` omitido se nulo; contas a receber = pedidos com `paid_date IS NULL`, somados por pedido e por cliente.

## Fora do escopo (não migrado)

Comando livre do sistema operacional (`!`), telas de demonstração (`d4_demo.4gl`), ajuda por tecla (F1/CTRL-F) e o submenu de saída dos relatórios (`Options`: File/Printer/Screen) — a saída é sempre a tela, com impressão pelo navegador.

## Estrutura

```
src/      app, rotas, schemas (zod), serviços, db (ibm_db), erros RFC 9457, swagger
public/   index.html, customer.html, orders.html, stock.html, reports.html, css/app.css, js/
tests/    api.test.ts, extra.test.ts, cleanup.ts
```
