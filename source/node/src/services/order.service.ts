import { Conn, withConnection, withTransaction } from '../db';
import { notFound, unprocessable } from '../errors';
import { COMPANY, MAX_ORDER_ITEMS, PREVIEW_FACTOR, SALES_TAX_RATE, SHIPPING_RATE, round2 } from '../config';
import { OrderBody, OrderPatch } from '../schemas';
import { Customer, Page, buildPage, customerExists, getCustomer } from './customer.service';

export interface OrderItem {
  itemNum: number;
  stockNum: number;
  manuCode: string;
  description: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Order {
  orderNum: number;
  orderDate: string | null;
  customerNum: number;
  poNum: string | null;
  shipInstruct: string | null;
  backlog: string | null;
  shipDate: string | null;
  shipWeight: number | null;
  shipCharge: number | null;
  paidDate: string | null;
  subtotal: number;
  /** RN-02: soma dos itens x 1.10 (d4_orders.4gl:156-169). */
  previewTotal: number;
  items?: OrderItem[];
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

const ORDER_COLS = `o.order_num, o.order_date, o.customer_num, o.po_num, o.ship_instruct, o.backlog,
       o.ship_date, o.ship_weight, o.ship_charge, o.paid_date,
       (SELECT SUM(i.total_price) FROM items i WHERE i.order_num = o.order_num) AS subtotal`;

function toOrder(r: Record<string, any>): Order {
  const subtotal = round2(Number(r.subtotal ?? 0));
  return {
    orderNum: Number(r.order_num),
    orderDate: r.order_date ?? null,
    customerNum: Number(r.customer_num),
    poNum: r.po_num ?? null,
    shipInstruct: r.ship_instruct ?? null,
    backlog: r.backlog ?? null,
    shipDate: r.ship_date ?? null,
    shipWeight: num(r.ship_weight),
    shipCharge: num(r.ship_charge),
    paidDate: r.paid_date ?? null,
    subtotal,
    previewTotal: round2(subtotal * PREVIEW_FACTOR) // RN-02
  };
}

const toItem = (r: Record<string, any>): OrderItem => ({
  itemNum: Number(r.item_num),
  stockNum: Number(r.stock_num),
  manuCode: r.manu_code,
  description: r.description ?? null,
  quantity: Number(r.quantity),
  unitPrice: Number(r.unit_price),
  totalPrice: Number(r.total_price)
});

/** d4_orders.4gl:257-264 (item_list): itens do pedido com descricao e preco de stock. */
async function loadItems(conn: Conn, orderNum: number): Promise<OrderItem[]> {
  const rows = await conn.query(
    `SELECT i.item_num, i.stock_num, i.manu_code, s.description, i.quantity, s.unit_price, i.total_price
       FROM items i, stock s
      WHERE i.order_num = ?
        AND i.stock_num = s.stock_num AND i.manu_code = s.manu_code
      ORDER BY i.item_num`,
    [orderNum]
  );
  return rows.map(toItem);
}

export async function loadOrder(conn: Conn, id: number): Promise<Order> {
  const r = await conn.queryOne(`SELECT ${ORDER_COLS} FROM orders o WHERE o.order_num = ?`, [id]);
  if (!r) throw notFound(`Order ${id} not found`);
  const order = toOrder(r);
  order.items = await loadItems(conn, id);
  return order;
}

export async function getOrder(id: number): Promise<Order> {
  return withConnection((conn) => loadOrder(conn, id));
}

/** d4_orders.4gl:244-250 (order_list): pedidos de um cliente. */
export async function listOrders(f: { customerNum?: number }, page: number, size: number): Promise<Page<Order>> {
  const where = f.customerNum !== undefined ? 'WHERE o.customer_num = ?' : '';
  const params = f.customerNum !== undefined ? [f.customerNum] : [];
  return withConnection(async (conn) => {
    const total = Number((await conn.queryOne(`SELECT COUNT(*) AS total FROM orders o ${where}`, params))?.total ?? 0);
    const rows = await conn.query(
      `SELECT SKIP ? FIRST ? ${ORDER_COLS} FROM orders o ${where} ORDER BY o.order_num`,
      [(page - 1) * size, size, ...params]
    );
    return buildPage(rows.map(toOrder), page, size, total);
  });
}

function dateParts(iso?: string): [number, number, number] {
  if (iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return [m, d, y];
  }
  const t = new Date(); // orderform.per f010: DEFAULT = TODAY
  return [t.getMonth() + 1, t.getDate(), t.getFullYear()];
}

/**
 * d4_orders.4gl:27-141 (add_order). Pedido e itens na MESMA conexao e transacao (116-136);
 * order_num via DBINFO('sqlca.sqlerrd1') (equivale a SQLCA.SQLERRD[2], linha 128); rollback em qualquer erro.
 */
export async function createOrder(b: OrderBody): Promise<Order> {
  // RN-05 (d4_globals.4gl:12 p_items ARRAY[10]; d4_orders.4gl:268-272): no maximo 10 itens -> 422
  if (b.items.length > MAX_ORDER_ITEMS) {
    throw unprocessable(`An order accepts at most ${MAX_ORDER_ITEMS} items`, [
      { field: 'items', message: `at most ${MAX_ORDER_ITEMS} items per order` }
    ]);
  }

  return withTransaction(async (conn) => {
    // RN-01 (d4_orders.4gl:32-51): cliente inexistente -> 404
    if (!(await customerExists(conn, b.customerNum))) throw notFound(`Customer ${b.customerNum} not found`);

    // RN-09 (d4_orders.4gl:203-213, insert_items): itens com quantity 0 sao ignorados
    const billable = b.items.filter((i) => i.quantity !== 0);

    // RN-08 (d4_orders.4gl:173-180 item_total / 303-323 get_item): unit_price vem de stock; total = quantity x unit_price
    const lines: { stockNum: number; manuCode: string; quantity: number; total: number }[] = [];
    for (const it of billable) {
      const s = await conn.queryOne<{ unit_price: number }>(
        'SELECT unit_price FROM stock WHERE stock_num = ? AND manu_code = ?',
        [it.stockNum, it.manuCode]
      );
      if (!s) throw notFound(`Stock item ${it.stockNum}/${it.manuCode} not found`);
      lines.push({
        stockNum: it.stockNum,
        manuCode: it.manuCode,
        quantity: it.quantity,
        total: round2(it.quantity * Number(s.unit_price))
      });
    }

    const [m, d, y] = dateParts(b.orderDate);
    await conn.query(
      `INSERT INTO orders (order_num, order_date, customer_num, ship_instruct, po_num)
       VALUES (0, MDY(?, ?, ?), ?, ?, ?)`,
      [m, d, y, b.customerNum, b.shipInstruct, b.poNum]
    );
    const orderNum = await conn.lastSerial();

    // RN-09 (d4_orders.4gl:183-198, renum_items): item_num sequencial a partir de 1
    for (let idx = 0; idx < lines.length; idx++) {
      const l = lines[idx];
      await conn.query(
        'INSERT INTO items (item_num, order_num, stock_num, manu_code, quantity, total_price) VALUES (?, ?, ?, ?, ?, ?)',
        [idx + 1, orderNum, l.stockNum, l.manuCode, l.quantity, l.total]
      );
    }
    return loadOrder(conn, orderNum);
  });
}

export interface Invoice {
  company: typeof COMPANY;
  customer: Customer;
  order: Omit<Order, 'items'>;
  items: (OrderItem & { manuName: string | null; unit: string | null; unitDescr: string | null })[];
  subtotal: number;
  shippingRate: number;
  shippingCharge: number;
  salesTaxRate: number;
  salesTax: number;
  total: number;
}

/** RN-03 (d4_orders.4gl:326-477, invoice/r_invoice): frete 3,5% e imposto 6,5% sobre o subtotal. */
export async function getInvoice(id: number): Promise<Invoice> {
  const order = await getOrder(id);
  const customer = await getCustomer(order.customerNum);
  const rows = await withConnection((conn) =>
    conn.query(
      `SELECT i.item_num, i.stock_num, i.manu_code, s.description, i.quantity, s.unit_price, i.total_price,
              s.unit, s.unit_descr, m.manu_name
         FROM items i, stock s, manufact m
        WHERE i.order_num = ?
          AND i.stock_num = s.stock_num AND i.manu_code = s.manu_code
          AND i.manu_code = m.manu_code
        ORDER BY i.item_num`,
      [id]
    )
  );
  const items = rows.map((r) => ({
    ...toItem(r),
    manuName: r.manu_name ?? null,
    unit: r.unit ?? null,
    unitDescr: r.unit_descr ?? null
  }));
  const subtotal = round2(items.reduce((acc, i) => acc + i.totalPrice, 0));
  const salesTax = round2(subtotal * SALES_TAX_RATE); // d4_orders.4gl:466
  const shippingCharge = round2(subtotal * SHIPPING_RATE); // d4_orders.4gl:467
  const { items: _omit, ...head } = order;
  return {
    company: COMPANY,
    customer,
    order: head,
    items,
    subtotal,
    shippingRate: SHIPPING_RATE,
    shippingCharge,
    salesTaxRate: SALES_TAX_RATE,
    salesTax,
    total: round2(subtotal + shippingCharge + salesTax) // d4_orders.4gl:472
  };
}

/**
 * Update-order (d4_orders.4gl:144-148, update_order era stub: "Enter shipping or payment data").
 * REGRA NOVA (sem codigo 4GL): altera somente dados de envio/pagamento; cliente, data e itens nao mudam.
 */
export async function updateOrder(id: number, p: OrderPatch): Promise<Order> {
  return withTransaction(async (conn) => {
    if (!(await conn.queryOne('SELECT order_num FROM orders WHERE order_num = ?', [id]))) {
      throw notFound(`Order ${id} not found`);
    }
    const sets: string[] = [];
    const params: unknown[] = [];
    // nomes de coluna fixos neste codigo (nunca vindos do usuario); valores sempre parametrizados
    const plain: [string, unknown][] = [
      ['ship_instruct', p.shipInstruct],
      ['backlog', p.backlog],
      ['ship_weight', p.shipWeight],
      ['ship_charge', p.shipCharge]
    ];
    for (const [col, v] of plain) {
      if (v === undefined) continue;
      sets.push(`${col} = ?`);
      params.push(v);
    }
    for (const [col, v] of [['ship_date', p.shipDate], ['paid_date', p.paidDate]] as [string, string | null | undefined][]) {
      if (v === undefined) continue;
      if (v === null) sets.push(`${col} = NULL`);
      else {
        const [y, m, d] = v.split('-').map(Number);
        sets.push(`${col} = MDY(?, ?, ?)`);
        params.push(m, d, y);
      }
    }
    await conn.query(`UPDATE orders SET ${sets.join(', ')} WHERE order_num = ?`, [...params, id]);
    return loadOrder(conn, id);
  });
}

/**
 * Delete-order (d4_orders.4gl:150-154, delete_order era stub: "Remove an order from the database").
 * REGRA NOVA: remove os itens e o pedido na mesma transacao (rollback em erro); inexistente -> 404.
 */
export async function deleteOrder(id: number): Promise<void> {
  await withTransaction(async (conn) => {
    if (!(await conn.queryOne('SELECT order_num FROM orders WHERE order_num = ?', [id]))) {
      throw notFound(`Order ${id} not found`);
    }
    await conn.query('DELETE FROM items WHERE order_num = ?', [id]);
    await conn.query('DELETE FROM orders WHERE order_num = ?', [id]);
  });
}
