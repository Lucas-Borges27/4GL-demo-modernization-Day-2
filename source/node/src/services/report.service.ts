import { withConnection } from '../db';
import { COMPANY, round2 } from '../config';
import { Customer, CustomerFilter, COLS as CUST_COLS, customerWhere, toCustomer } from './customer.service';
import { StockItem, listStockAll } from './stock.service';

/**
 * Labels - d4_report.4gl:38-126 (print_labels / labels_report).
 * CONSTRUCT ON customer.* + "order by zipcode"; cada etiqueta: fname lname / company / address1 /
 * address2 (somente se nao nulo) / "city, state  zipcode".
 */
export interface Label {
  customerNum: number;
  lines: string[];
}

export function labelLines(c: Customer): string[] {
  const lines = [
    [c.fname, c.lname].filter(Boolean).join(' '),
    c.company ?? '',
    c.address1 ?? ''
  ];
  if (c.address2 !== null) lines.push(c.address2); // IF rl.address2 IS NOT NULL
  lines.push(`${c.city ?? ''}, ${c.state ?? ''}  ${c.zipcode ?? ''}`); // city CLIPPED, ", ", state, 2 SPACES, zipcode
  return lines;
}

export async function labelsReport(f: CustomerFilter): Promise<Label[]> {
  const { where, params } = customerWhere(f);
  return withConnection(async (conn) => {
    const rows = await conn.query(`SELECT ${CUST_COLS} FROM customer ${where} ORDER BY zipcode, customer_num`, params);
    return rows.map(toCustomer).map((c) => ({ customerNum: c.customerNum, lines: labelLines(c) }));
  });
}

/**
 * Accounts-receivable - d4_report.4gl:129-241 (print_ar / ar_report).
 * Pedidos nao pagos (paid_date IS NULL) com itens, agrupados por cliente e pedido, soma de total_price.
 */
export interface ArOrder {
  orderNum: number;
  orderDate: string | null;
  shipDate: string | null;
  amount: number;
}
export interface ArCustomer {
  customerNum: number;
  fname: string | null;
  lname: string | null;
  company: string | null;
  orders: ArOrder[];
  total: number;
}
export interface ArReport {
  company: typeof COMPANY;
  title: string;
  customers: ArCustomer[];
}

export async function arReport(f: { customerNum?: number }): Promise<ArReport> {
  const extra = f.customerNum !== undefined ? ' AND customer.customer_num = ?' : '';
  const params = f.customerNum !== undefined ? [f.customerNum] : [];
  const rows = await withConnection((conn) =>
    conn.query(
      `SELECT customer.customer_num, customer.fname, customer.lname, customer.company,
              orders.order_num, orders.order_date, orders.ship_date, SUM(items.total_price) AS amount
         FROM customer, orders, items
        WHERE customer.customer_num = orders.customer_num
          AND orders.paid_date IS NULL
          AND orders.order_num = items.order_num${extra}
        GROUP BY customer.customer_num, customer.fname, customer.lname, customer.company,
                 orders.order_num, orders.order_date, orders.ship_date
        ORDER BY 1, 5`,
      params
    )
  );
  const customers: ArCustomer[] = [];
  for (const r of rows) {
    const num = Number(r.customer_num);
    let c = customers[customers.length - 1];
    if (!c || c.customerNum !== num) {
      c = { customerNum: num, fname: r.fname ?? null, lname: r.lname ?? null, company: r.company ?? null, orders: [], total: 0 };
      customers.push(c);
    }
    const amount = round2(Number(r.amount));
    c.orders.push({ orderNum: Number(r.order_num), orderDate: r.order_date ?? null, shipDate: r.ship_date ?? null, amount });
    c.total = round2(c.total + amount);
  }
  return { company: COMPANY, title: 'Statement of ACCOUNTS RECEIVABLE', customers };
}

/**
 * Backlog - d4_report.4gl:267-269 (print_backlog era stub: "Print backlogged orders").
 * REGRA NOVA: pedidos com backlog = 'y' (sem distinguir maiuscula, pois o banco tem 'n' e 'N').
 */
export interface BacklogOrder {
  orderNum: number;
  orderDate: string | null;
  customerNum: number;
  fname: string | null;
  lname: string | null;
  company: string | null;
  poNum: string | null;
  amount: number;
}

export async function backlogReport(f: { customerNum?: number }): Promise<BacklogOrder[]> {
  const extra = f.customerNum !== undefined ? ' AND o.customer_num = ?' : '';
  const params = f.customerNum !== undefined ? [f.customerNum] : [];
  const rows = await withConnection((conn) =>
    conn.query(
      `SELECT o.order_num, o.order_date, o.customer_num, c.fname, c.lname, c.company, o.po_num,
              (SELECT SUM(i.total_price) FROM items i WHERE i.order_num = o.order_num) AS amount
         FROM orders o, customer c
        WHERE o.customer_num = c.customer_num AND UPPER(o.backlog) = 'Y'${extra}
        ORDER BY o.order_date, o.order_num`,
      params
    )
  );
  return rows.map((r) => ({
    orderNum: Number(r.order_num),
    orderDate: r.order_date ?? null,
    customerNum: Number(r.customer_num),
    fname: r.fname ?? null,
    lname: r.lname ?? null,
    company: r.company ?? null,
    poNum: r.po_num ?? null,
    amount: round2(Number(r.amount ?? 0))
  }));
}

/** Stock-list - d4_report.4gl:272-274 (print_stock era stub: "Print stock available"). REGRA NOVA. */
export async function stockListReport(f: { stockNum?: number; manuCode?: string; description?: string }): Promise<StockItem[]> {
  return listStockAll(f);
}
