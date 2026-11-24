import request from 'supertest';
import { createApp } from '../src/app';
import { withConnection } from '../src/db';
import { Cleanup } from './cleanup';

/**
 * Testes contra o banco Informix REAL (DRDA/ibm_db). Nenhum mock.
 * Cada teste cria os proprios dados (clientes com lname unico) e os remove no afterEach;
 * nenhuma asserção depende de contagens globais.
 */
const app = createApp();
const uniq = () => Math.random().toString(36).slice(2, 8);
let cleanup = new Cleanup();

let stock: { stockNum: number; manuCode: string; unitPrice: number; description: string };

async function newCustomer(extra: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/customers')
    .send({ fname: 'Ana', lname: `T${uniq()}`, company: 'Jest Co', state: 'CA', zipcode: '94025', ...extra });
  expect(res.status).toBe(201);
  cleanup.customer(res.body.customerNum);
  return res.body as { customerNum: number; lname: string };
}

async function postOrder(customerNum: number, items: unknown[], extra: Record<string, unknown> = {}) {
  const res = await request(app).post('/api/orders').send({ customerNum, items, ...extra });
  if (res.status === 201) cleanup.order(res.body.orderNum);
  return res;
}

const item = (quantity: number, over: Record<string, unknown> = {}) => ({
  stockNum: stock.stockNum,
  manuCode: stock.manuCode,
  quantity,
  ...over
});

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
  expect(s.status).toBe(200);
  stock = s.body.content[0];
  expect(stock).toBeDefined();
});

afterEach(async () => {
  await cleanup.run();
});

describe('Clientes (d4_cust.4gl, custform.per)', () => {
  test('POST /customers cria: customerNum gerado, state em maiusculas, CHAR sem espacos a direita', async () => {
    const lname = `T${uniq()}`;
    const res = await request(app).post('/api/customers').send({ fname: 'Ana', lname, state: 'ca', customerNum: 1 });
    expect(res.status).toBe(201);
    cleanup.customer(res.body.customerNum);
    expect(res.body.customerNum).toBeGreaterThan(1); // customer_num e NOENTRY: o enviado e ignorado
    expect(res.body.state).toBe('CA');
    expect(res.body.fname).toBe('Ana'); // CHAR(15) sem padding
    expect(res.body.lname).toBe(lname);
    expect(res.headers.location).toBe(`/api/customers/${res.body.customerNum}`);
  });

  test('GET /customers/:id retorna o cliente; inexistente -> 404', async () => {
    const c = await newCustomer();
    const ok = await request(app).get(`/api/customers/${c.customerNum}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ customerNum: c.customerNum, lname: c.lname, state: 'CA', zipcode: '94025' });
    expectProblem(await request(app).get('/api/customers/999999999'), 404);
  });

  test('GET /customers/:id invalido -> 400 com violations', async () => {
    const res = await request(app).get('/api/customers/abc');
    expectProblem(res, 400);
    expect(res.body.violations[0].field).toBe('id');
  });

  test('PUT /customers/:id altera; state em maiusculas; inexistente -> 404', async () => {
    const c = await newCustomer();
    const ok = await request(app).put(`/api/customers/${c.customerNum}`).send({ fname: 'Novo', lname: c.lname, state: 'ny' });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ customerNum: c.customerNum, fname: 'Novo', state: 'NY' });
    expectProblem(await request(app).put('/api/customers/999999999').send({ lname: 'X' }), 404);
  });

  test('GET /customers filtra por exemplo e navega 1 registro por pagina (First/Next/Last)', async () => {
    const lname = `Pg${uniq()}`;
    const a = await newCustomer({ lname, state: 'CA' });
    const b = await newCustomer({ lname, state: 'NY' });

    const p1 = await request(app).get(`/api/customers?lname=${lname}&size=1&page=1`);
    expect(p1.status).toBe(200);
    expect(p1.body).toMatchObject({ page: 1, size: 1, totalElements: 2, totalPages: 2 });
    const p2 = await request(app).get(`/api/customers?lname=${lname}&size=1&page=2`);
    expect([p1.body.content[0].customerNum, p2.body.content[0].customerNum].sort()).toEqual(
      [a.customerNum, b.customerNum].sort()
    );

    const ny = await request(app).get(`/api/customers?lname=${lname}&state=ny`);
    expect(ny.body.totalElements).toBe(1);
    expect(ny.body.content[0].customerNum).toBe(b.customerNum);

    const wild = await request(app).get(`/api/customers?lname=${lname.slice(0, 4)}*`);
    expect(wild.body.content.some((x: any) => x.customerNum === a.customerNum)).toBe(true);

    const none = await request(app).get(`/api/customers?lname=NAOEXISTE${uniq()}`);
    expect(none.status).toBe(200);
    expect(none.body.totalElements).toBe(0);
  });

  test('GET /customers com size acima de 100 -> 400 com violations', async () => {
    const res = await request(app).get('/api/customers?size=200');
    expectProblem(res, 400);
    expect(res.body.violations.some((v: any) => v.field === 'size')).toBe(true);
  });

  test('DELETE /customers/:id sem pedidos -> 204; depois 404', async () => {
    const c = await newCustomer();
    expect((await request(app).delete(`/api/customers/${c.customerNum}`)).status).toBe(204);
    expectProblem(await request(app).get(`/api/customers/${c.customerNum}`), 404);
    expectProblem(await request(app).delete(`/api/customers/${c.customerNum}`), 404);
  });
});

describe('Regras de negocio', () => {
  test('RN-01: pedido para cliente inexistente -> 404 e nada gravado', async () => {
    const res = await postOrder(999999999, [item(1)]);
    expectProblem(res, 404);
    expect(res.body.detail).toMatch(/999999999/);
  });

  test('RN-02: previewTotal = subtotal x 1.10', async () => {
    const c = await newCustomer();
    const created = await postOrder(c.customerNum, [item(4)]);
    expect(created.status).toBe(201);
    const res = await request(app).get(`/api/orders/${created.body.orderNum}`);
    expect(res.status).toBe(200);
    const subtotal = 4 * stock.unitPrice;
    expect(res.body.subtotal).toBeCloseTo(subtotal, 2);
    expect(res.body.previewTotal).toBeCloseTo(subtotal * 1.1, 2);
  });

  test('RN-03: fatura com frete 0.035 e imposto 0.065 sobre o subtotal', async () => {
    const c = await newCustomer();
    const created = await postOrder(c.customerNum, [item(2), item(3)]);
    const res = await request(app).get(`/api/orders/${created.body.orderNum}/invoice`);
    expect(res.status).toBe(200);
    const sub = 5 * stock.unitPrice;
    expect(res.body.shippingRate).toBe(0.035);
    expect(res.body.salesTaxRate).toBe(0.065);
    expect(res.body.subtotal).toBeCloseTo(sub, 2);
    expect(res.body.shippingCharge).toBeCloseTo(sub * 0.035, 2);
    expect(res.body.salesTax).toBeCloseTo(sub * 0.065, 2);
    expect(res.body.total).toBeCloseTo(sub * 1.1, 2);
    expect(res.body.customer.customerNum).toBe(c.customerNum);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0].manuName).toBeTruthy();
    expectProblem(await request(app).get('/api/orders/999999999/invoice'), 404);
  });

  test('RN-04: stockNum, manuCode e quantity obrigatorios -> 400 com violations por campo', async () => {
    const c = await newCustomer();
    const res = await postOrder(c.customerNum, [{}]);
    expectProblem(res, 400);
    const fields = res.body.violations.map((v: any) => v.field);
    expect(fields).toEqual(expect.arrayContaining(['items.0.stockNum', 'items.0.manuCode', 'items.0.quantity']));
    // cada campo individualmente
    for (const missing of ['stockNum', 'manuCode', 'quantity']) {
      const body: Record<string, unknown> = item(1);
      delete body[missing];
      const r = await postOrder(c.customerNum, [body]);
      expectProblem(r, 400);
      expect(r.body.violations.map((v: any) => v.field)).toContain(`items.0.${missing}`);
    }
    expect((await request(app).get(`/api/orders?customerNum=${c.customerNum}`)).body.totalElements).toBe(0);
  });

  test('RN-05: 10 itens passam; 11 itens -> 422', async () => {
    const c = await newCustomer();
    const ten = await postOrder(c.customerNum, Array.from({ length: 10 }, () => item(1)));
    expect(ten.status).toBe(201);
    expect(ten.body.items).toHaveLength(10);

    const c2 = await newCustomer();
    const res = await postOrder(c2.customerNum, Array.from({ length: 11 }, () => item(1)));
    expectProblem(res, 422);
    expect((await request(app).get(`/api/orders?customerNum=${c2.customerNum}`)).body.totalElements).toBe(0);
  });

  test('RN-06: excluir cliente com pedidos -> 409 e o cliente permanece', async () => {
    const c = await newCustomer();
    expect((await postOrder(c.customerNum, [item(1)])).status).toBe(201);
    expectProblem(await request(app).delete(`/api/customers/${c.customerNum}`), 409);
    expect((await request(app).get(`/api/customers/${c.customerNum}`)).status).toBe(200);
  });

  test('RN-07: estado inexistente em state -> 422 (POST e PUT); minusculas sao normalizadas', async () => {
    const bad = await request(app).post('/api/customers').send({ lname: 'Bad', state: 'zz' });
    expectProblem(bad, 422);
    expect(bad.body.violations[0].field).toBe('state');

    const c = await newCustomer();
    expectProblem(await request(app).put(`/api/customers/${c.customerNum}`).send({ lname: c.lname, state: 'ZZ' }), 422);
    const ok = await request(app).put(`/api/customers/${c.customerNum}`).send({ lname: c.lname, state: 'tx' });
    expect(ok.body.state).toBe('TX');
  });

  test('RN-08: totalPrice = quantity x unitPrice da tabela stock (manuCode em maiusculas)', async () => {
    const c = await newCustomer();
    const res = await postOrder(c.customerNum, [item(3, { manuCode: stock.manuCode.toLowerCase() })]);
    expect(res.status).toBe(201);
    expect(res.body.items[0].manuCode).toBe(stock.manuCode);
    expect(res.body.items[0].unitPrice).toBeCloseTo(stock.unitPrice, 2);
    expect(res.body.items[0].totalPrice).toBeCloseTo(3 * stock.unitPrice, 2);
    expect(res.body.items[0].description).toBe(stock.description);
  });

  test('RN-09: itemNum a partir de 1 e sequencial; itens com quantity 0 ignorados', async () => {
    const c = await newCustomer();
    const res = await postOrder(c.customerNum, [item(0), item(2), item(0), item(5)]);
    expect(res.status).toBe(201);
    expect(res.body.items.map((i: any) => i.itemNum)).toEqual([1, 2]);
    expect(res.body.items.map((i: any) => i.quantity)).toEqual([2, 5]);
  });

  test('Transacao: item de estoque inexistente -> 404 e rollback total (pedido nao fica gravado)', async () => {
    const c = await newCustomer();
    const res = await postOrder(c.customerNum, [item(1), { stockNum: 99999, manuCode: 'ZZZ', quantity: 1 }]);
    expectProblem(res, 404);
    const list = await request(app).get(`/api/orders?customerNum=${c.customerNum}`);
    expect(list.body.totalElements).toBe(0);
  });

  test('order_num via DBINFO: pedidos consecutivos recebem numeros distintos e crescentes', async () => {
    const c = await newCustomer();
    const a = await postOrder(c.customerNum, [item(1)]);
    const b = await postOrder(c.customerNum, [item(1)]);
    expect(a.body.orderNum).toBeGreaterThan(0);
    expect(b.body.orderNum).toBeGreaterThan(a.body.orderNum);
    expect(a.body.customerNum).toBe(c.customerNum);
  });
});

describe('Pedidos (d4_orders.4gl, orderform.per)', () => {
  test('POST /orders: 201 com Location, orderDate padrao hoje, poNum e shipInstruct sem espacos', async () => {
    const c = await newCustomer();
    const res = await postOrder(c.customerNum, [item(1)], { poNum: 'PO1', shipInstruct: 'deixar na portaria' });
    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/orders/${res.body.orderNum}`);
    expect(res.body).toMatchObject({ poNum: 'PO1', shipInstruct: 'deixar na portaria' });
    expect(res.body.orderDate).toBeTruthy();
  });

  test('POST /orders sem itens ou sem customerNum -> 400', async () => {
    const c = await newCustomer();
    expectProblem(await postOrder(c.customerNum, []), 400);
    const r = await request(app).post('/api/orders').send({ items: [item(1)] });
    expectProblem(r, 400);
    expect(r.body.violations.map((v: any) => v.field)).toContain('customerNum');
  });

  test('GET /orders?customerNum lista e pagina os pedidos do cliente', async () => {
    const c = await newCustomer();
    const o1 = await postOrder(c.customerNum, [item(1)]);
    const o2 = await postOrder(c.customerNum, [item(2)]);
    const p1 = await request(app).get(`/api/orders?customerNum=${c.customerNum}&size=1&page=1`);
    expect(p1.body).toMatchObject({ totalElements: 2, totalPages: 2 });
    expect(p1.body.content[0].orderNum).toBe(o1.body.orderNum);
    const p2 = await request(app).get(`/api/orders?customerNum=${c.customerNum}&size=1&page=2`);
    expect(p2.body.content[0].orderNum).toBe(o2.body.orderNum);
  });

  test('GET /orders/:id inexistente -> 404', async () => {
    expectProblem(await request(app).get('/api/orders/999999999'), 404);
  });
});

describe('Consultas auxiliares', () => {
  test('GET /states: codigos em maiusculas e sem espacos a direita', async () => {
    const res = await request(app).get('/api/states');
    expect(res.status).toBe(200);
    expect(res.body.find((s: any) => s.code === 'CA')).toBeDefined();
    expect(res.body.every((s: any) => s.code === s.code.trimEnd() && s.code === s.code.toUpperCase())).toBe(true);
  });

  test('GET /stock (filtro manuCode) e GET /stock/:stockNum/:manuCode', async () => {
    const page = await request(app).get(`/api/stock?size=5&manuCode=${stock.manuCode.toLowerCase()}`);
    expect(page.status).toBe(200);
    expect(page.body.content.length).toBeGreaterThan(0);
    expect(page.body.content.every((s: any) => s.manuCode === stock.manuCode)).toBe(true);

    const ok = await request(app).get(`/api/stock/${stock.stockNum}/${stock.manuCode.toLowerCase()}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ stockNum: stock.stockNum, manuCode: stock.manuCode });
    expect(ok.body.unitPrice).toBeCloseTo(stock.unitPrice, 2);
    expectProblem(await request(app).get('/api/stock/99999/ZZZ'), 404);
  });
});

describe('Contrato de erros RFC 9457 e infraestrutura', () => {
  test('JSON malformado -> 400; rota inexistente -> 404', async () => {
    const bad = await request(app).post('/api/customers').set('Content-Type', 'application/json').send('{oops');
    expectProblem(bad, 400);
    expectProblem(await request(app).get('/api/nao-existe'), 404);
  });

  test('Telas e Swagger sao servidos', async () => {
    for (const p of ['/', '/index.html', '/customer.html', '/orders.html']) {
      const r = await request(app).get(p);
      expect(r.status).toBe(200);
      expect(r.headers['content-type']).toMatch(/text\/html/);
    }
    expect((await request(app).get('/swagger/')).status).toBe(200);
  });
});
