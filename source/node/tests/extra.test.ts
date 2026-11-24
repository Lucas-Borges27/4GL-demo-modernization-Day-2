import request from 'supertest';
import { createApp } from '../src/app';
import { withConnection } from '../src/db';
import { Cleanup } from './cleanup';

/**
 * Opcoes que eram stubs no 4GL ("This option has not been implemented"):
 * Update-order / Delete-order (d4_orders.4gl:144-154), Add/Find/Update/Delete-stock (d4_stock.4gl)
 * e relatorios Backlog / Stock-list (d4_report.4gl:267-274); mais Labels e Accounts-receivable
 * (d4_report.4gl:38-241). Banco Informix REAL, sem mock. Cada teste cria e remove so os seus dados.
 */
const app = createApp();
const uniq = () => Math.random().toString(36).slice(2, 8);
const cleanup = new Cleanup();
let stock: { stockNum: number; manuCode: string; unitPrice: number };

async function newCustomer(extra: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/customers')
    .send({ fname: 'Ana', lname: `X${uniq()}`, company: 'Jest Co', address1: 'Rua 1', state: 'CA', zipcode: '94025', ...extra });
  expect(res.status).toBe(201);
  cleanup.customer(res.body.customerNum);
  return res.body as { customerNum: number; lname: string };
}

async function newOrder(customerNum: number, quantity = 2) {
  const res = await request(app)
    .post('/api/orders')
    .send({ customerNum, items: [{ stockNum: stock.stockNum, manuCode: stock.manuCode, quantity }] });
  expect(res.status).toBe(201);
  cleanup.order(res.body.orderNum);
  return res.body as { orderNum: number; subtotal: number };
}

/** stock_num exclusivo deste teste (faixa muito acima da existente) com fabricante real. */
const freshStockNum = () => 20000 + Math.floor(Math.random() * 12000);
let manu: string;

function expectProblem(res: request.Response, status: number) {
  expect(res.status).toBe(status);
  expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
  expect(res.body).toMatchObject({ title: expect.any(String), status, detail: expect.any(String) });
  expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
}

beforeAll(async () => {
  try {
    await withConnection((c) => c.queryOne('SELECT COUNT(*) AS n FROM systables WHERE tabid = 1'));
  } catch (e) {
    throw new Error(`BANCO INFORMIX INACESSIVEL (DRDA). Verifique o .env. Causa: ${(e as Error).message}`);
  }
  const s = await request(app).get('/api/stock?size=1');
  stock = s.body.content[0];
  const m = await request(app).get('/api/manufacturers');
  expect(m.status).toBe(200);
  manu = m.body[0].manuCode;
});

afterEach(async () => {
  await cleanup.run();
});

describe('Update-order (stub no 4GL: d4_orders.4gl:144-148)', () => {
  test('PATCH /orders/:id altera envio/pagamento; null limpa; itens e cliente nao mudam', async () => {
    const c = await newCustomer();
    const o = await newOrder(c.customerNum);
    const res = await request(app)
      .patch(`/api/orders/${o.orderNum}`)
      .send({ shipInstruct: '  express  ', backlog: 'Y', shipDate: '2024-03-05', shipWeight: 12.5, shipCharge: 7.25, paidDate: '2024-04-01' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      orderNum: o.orderNum,
      customerNum: c.customerNum,
      shipInstruct: 'express',
      backlog: 'y',
      shipDate: '2024-03-05',
      shipWeight: 12.5,
      shipCharge: 7.25,
      paidDate: '2024-04-01',
      subtotal: o.subtotal
    });
    expect(res.body.items).toHaveLength(1);

    const cleared = await request(app).patch(`/api/orders/${o.orderNum}`).send({ paidDate: null, shipInstruct: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.paidDate).toBeNull();
    expect(cleared.body.shipInstruct).toBeNull();
    expect(cleared.body.shipDate).toBe('2024-03-05'); // ausente = nao altera
  });

  test('PATCH inexistente -> 404; corpo vazio, backlog e datas invalidos -> 400 com violations', async () => {
    expectProblem(await request(app).patch('/api/orders/999999999').send({ backlog: 'y' }), 404);
    const c = await newCustomer();
    const o = await newOrder(c.customerNum);
    const empty = await request(app).patch(`/api/orders/${o.orderNum}`).send({});
    expectProblem(empty, 400);
    expect(empty.body.violations?.length).toBeGreaterThan(0);
    for (const bad of [{ backlog: 'x' }, { shipDate: '2024-02-31' }, { paidDate: '05/04/2024' }, { shipCharge: 'abc' }]) {
      const r = await request(app).patch(`/api/orders/${o.orderNum}`).send(bad);
      expectProblem(r, 400);
      expect(r.body.violations.length).toBeGreaterThan(0);
    }
  });
});

describe('Delete-order (stub no 4GL: d4_orders.4gl:150-154)', () => {
  test('DELETE /orders/:id remove pedido e itens; depois 404', async () => {
    const c = await newCustomer();
    const o = await newOrder(c.customerNum);
    expect((await request(app).delete(`/api/orders/${o.orderNum}`)).status).toBe(204);
    expectProblem(await request(app).get(`/api/orders/${o.orderNum}`), 404);
    const left = await withConnection((conn) => conn.queryOne('SELECT COUNT(*) AS n FROM items WHERE order_num = ?', [o.orderNum]));
    expect(Number(left?.n)).toBe(0);
    expectProblem(await request(app).delete(`/api/orders/${o.orderNum}`), 404);
    // sem pedidos, o cliente passa a poder ser excluido (RN-06 deixa de bloquear)
    expect((await request(app).delete(`/api/customers/${c.customerNum}`)).status).toBe(204);
  });
});

describe('Stock (stubs no 4GL: d4_stock.4gl)', () => {
  test('POST /stock cria (manuCode em maiusculas, CHAR sem espacos); duplicado -> 409', async () => {
    const stockNum = freshStockNum();
    const body = { stockNum, manuCode: manu.toLowerCase(), description: '  test item ', unitPrice: 12.34, unit: 'each', unitDescr: 'one' };
    const res = await request(app).post('/api/stock').send(body);
    cleanup.stock(stockNum, manu);
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/stock/${stockNum}/${manu}`);
    expect(res.body).toMatchObject({ stockNum, manuCode: manu, description: 'test item', unitPrice: 12.34, unit: 'each' });
    expect(res.body.manuName).toBeTruthy();
    expectProblem(await request(app).post('/api/stock').send(body), 409);
  });

  test('POST /stock: fabricante inexistente -> 422; campos obrigatorios/invalidos -> 400', async () => {
    const r422 = await request(app).post('/api/stock').send({ stockNum: freshStockNum(), manuCode: 'ZZZ', unitPrice: 1 });
    expectProblem(r422, 422);
    expect(r422.body.violations[0].field).toBe('manuCode');
    const r400 = await request(app).post('/api/stock').send({ description: 'x' });
    expectProblem(r400, 400);
    expect(r400.body.violations.map((v: any) => v.field)).toEqual(expect.arrayContaining(['stockNum', 'manuCode', 'unitPrice']));
    expectProblem(await request(app).post('/api/stock').send({ stockNum: freshStockNum(), manuCode: manu, unitPrice: 1.234 }), 400);
  });

  test('GET /stock?stockNum= encontra (Find-stock); PUT altera sem mudar a chave; inexistente -> 404', async () => {
    const stockNum = freshStockNum();
    expect((await request(app).post('/api/stock').send({ stockNum, manuCode: manu, description: 'before', unitPrice: 5 })).status).toBe(201);
    cleanup.stock(stockNum, manu);
    const found = await request(app).get(`/api/stock?stockNum=${stockNum}`);
    expect(found.status).toBe(200);
    expect(found.body.content).toHaveLength(1);

    const put = await request(app).put(`/api/stock/${stockNum}/${manu.toLowerCase()}`).send({ description: 'after', unitPrice: 6.5, unit: 'box' });
    expect(put.status).toBe(200);
    expect(put.body).toMatchObject({ stockNum, manuCode: manu, description: 'after', unitPrice: 6.5, unit: 'box' });
    expectProblem(await request(app).put(`/api/stock/${stockNum}/${manu}`).send({ description: 'x' }), 400);
    expectProblem(await request(app).put('/api/stock/99999/ZZZ').send({ unitPrice: 1 }), 404);
  });

  test('DELETE /stock remove item sem uso (204, depois 404); inexistente -> 404', async () => {
    const stockNum = freshStockNum();
    await request(app).post('/api/stock').send({ stockNum, manuCode: manu, unitPrice: 3 });
    cleanup.stock(stockNum, manu);
    expect((await request(app).delete(`/api/stock/${stockNum}/${manu}`)).status).toBe(204);
    expectProblem(await request(app).get(`/api/stock/${stockNum}/${manu}`), 404);
    expectProblem(await request(app).delete(`/api/stock/${stockNum}/${manu}`), 404);
  });

  test('DELETE /stock usado em item de pedido -> 409 e o item permanece', async () => {
    const stockNum = freshStockNum();
    await request(app).post('/api/stock').send({ stockNum, manuCode: manu, unitPrice: 10 });
    cleanup.stock(stockNum, manu);
    const c = await newCustomer();
    const ord = await request(app).post('/api/orders').send({ customerNum: c.customerNum, items: [{ stockNum, manuCode: manu, quantity: 3 }] });
    expect(ord.status).toBe(201);
    cleanup.order(ord.body.orderNum);
    expect(ord.body.items[0].totalPrice).toBe(30); // RN-08 com o item recem criado
    expectProblem(await request(app).delete(`/api/stock/${stockNum}/${manu}`), 409);
    expect((await request(app).get(`/api/stock/${stockNum}/${manu}`)).status).toBe(200);
  });

  test('GET /manufacturers lista fabricantes sem espacos a direita', async () => {
    const res = await request(app).get('/api/manufacturers');
    expect(res.status).toBe(200);
    expect(res.body.some((m: any) => m.manuCode === manu)).toBe(true);
    expect(res.body.every((m: any) => m.manuCode === m.manuCode.trim())).toBe(true);
  });
});

describe('Relatorios (d4_report.4gl)', () => {
  test('Labels: formato da etiqueta, address2 omitido se nulo, ordenado por zipcode', async () => {
    const tag = `L${uniq()}`;
    const a = await newCustomer({ fname: 'Bia', lname: `${tag}a`, company: 'Co A', address1: 'Rua A', address2: 'Sala 2', city: 'Menlo Park', zipcode: '94025' });
    const b = await newCustomer({ fname: 'Caio', lname: `${tag}b`, company: 'Co B', address1: 'Rua B', city: 'Denver', state: 'co', zipcode: '80001' });
    const res = await request(app).get(`/api/reports/labels?lname=${tag}*`);
    expect(res.status).toBe(200);
    expect(res.body.map((l: any) => l.customerNum)).toEqual([b.customerNum, a.customerNum]); // 80001 antes de 94025
    expect(res.body[1].lines).toEqual(['Bia ' + a.lname, 'Co A', 'Rua A', 'Sala 2', 'Menlo Park, CA  94025']);
    expect(res.body[0].lines).toEqual(['Caio ' + b.lname, 'Co B', 'Rua B', 'Denver, CO  80001']);
  });

  test('Accounts-receivable: pedido nao pago aparece com soma; pago some', async () => {
    const c = await newCustomer();
    const o = await newOrder(c.customerNum, 2);
    const res = await request(app).get(`/api/reports/accounts-receivable?customerNum=${c.customerNum}`);
    expect(res.status).toBe(200);
    expect(res.body.customers).toHaveLength(1);
    expect(res.body.customers[0]).toMatchObject({ customerNum: c.customerNum, total: o.subtotal });
    expect(res.body.customers[0].orders).toEqual([expect.objectContaining({ orderNum: o.orderNum, amount: o.subtotal })]);

    await request(app).patch(`/api/orders/${o.orderNum}`).send({ paidDate: '2024-04-01' });
    const paid = await request(app).get(`/api/reports/accounts-receivable?customerNum=${c.customerNum}`);
    expect(paid.body.customers).toHaveLength(0);
  });

  test('Backlog: so pedidos com backlog y (qualquer caixa)', async () => {
    const c = await newCustomer();
    const yes = await newOrder(c.customerNum);
    const no = await newOrder(c.customerNum);
    await request(app).patch(`/api/orders/${yes.orderNum}`).send({ backlog: 'y' });
    await request(app).patch(`/api/orders/${no.orderNum}`).send({ backlog: 'n' });
    const res = await request(app).get(`/api/reports/backlog?customerNum=${c.customerNum}`);
    expect(res.status).toBe(200);
    expect(res.body.map((r: any) => r.orderNum)).toEqual([yes.orderNum]);
    expect(res.body[0]).toMatchObject({ customerNum: c.customerNum, amount: yes.subtotal });
  });

  test('Stock-list: filtra por stockNum e manuCode, com fabricante e preco', async () => {
    const stockNum = freshStockNum();
    await request(app).post('/api/stock').send({ stockNum, manuCode: manu, description: 'rpt', unitPrice: 9.99 });
    cleanup.stock(stockNum, manu);
    const res = await request(app).get(`/api/reports/stock-list?stockNum=${stockNum}&manuCode=${manu.toLowerCase()}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([expect.objectContaining({ stockNum, manuCode: manu, description: 'rpt', unitPrice: 9.99 })]);
    expectProblem(await request(app).get('/api/reports/stock-list?stockNum=abc'), 400);
  });
});

describe('Telas novas', () => {
  test('stock.html e reports.html sao servidos', async () => {
    for (const p of ['/stock.html', '/reports.html']) {
      const r = await request(app).get(p);
      expect(r.status).toBe(200);
      expect(r.headers['content-type']).toMatch(/text\/html/);
    }
  });
});
