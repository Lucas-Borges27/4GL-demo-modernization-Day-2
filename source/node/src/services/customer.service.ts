import { Conn, withConnection, withTransaction } from '../db';
import { conflict, notFound, unprocessable } from '../errors';
import { CustomerBody } from '../schemas';

export interface Customer {
  customerNum: number;
  fname: string | null;
  lname: string | null;
  company: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  state: string | null;
  zipcode: string | null;
  phone: string | null;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export function buildPage<T>(content: T[], page: number, size: number, total: number): Page<T> {
  return { content, page, size, totalElements: total, totalPages: Math.max(1, Math.ceil(total / size)) };
}

export const COLS = 'customer_num, fname, lname, company, address1, address2, city, state, zipcode, phone';

export const toCustomer = (r: Record<string, any>): Customer => ({
  customerNum: Number(r.customer_num),
  fname: r.fname ?? null,
  lname: r.lname ?? null,
  company: r.company ?? null,
  address1: r.address1 ?? null,
  address2: r.address2 ?? null,
  city: r.city ?? null,
  state: r.state ?? null,
  zipcode: r.zipcode ?? null,
  phone: r.phone ?? null
});

export async function customerExists(conn: Conn, id: number): Promise<boolean> {
  return (await conn.queryOne('SELECT customer_num FROM customer WHERE customer_num = ?', [id])) !== null;
}

export interface CustomerFilter {
  customerNum?: number;
  fname?: string;
  lname?: string;
  company?: string;
  address1?: string;
  address2?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  phone?: string;
}

/**
 * d4_cust.4gl:110 / d4_report.4gl (CONSTRUCT ON customer.*): consulta por exemplo.
 * Igualdade por padrao; '*' e '?' funcionam como curingas do CONSTRUCT. SQL parametrizado.
 */
export function customerWhere(f: CustomerFilter): { where: string; params: unknown[] } {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.customerNum !== undefined) {
    where.push('customer_num = ?');
    params.push(f.customerNum);
  }
  const text = ['fname', 'lname', 'company', 'address1', 'address2', 'city', 'state', 'zipcode', 'phone'] as const;
  for (const k of text) {
    const v = f[k];
    if (v === undefined) continue;
    // nomes de coluna vem da lista fixa acima (nunca do usuario)
    where.push(`UPPER(${k}) LIKE ?`);
    params.push(v.toUpperCase().replace(/\*/g, '%').replace(/\?/g, '_'));
  }
  return { where: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

/**
 * RN-07 (d4_cust.4gl:260-283, statehelp): estado precisa existir na tabela state.
 * O UPSHIFT (custform.per a0) ja foi aplicado no schema.
 */
async function assertStateExists(conn: Conn, state: string | null): Promise<void> {
  if (!state) return;
  const r = await conn.queryOne('SELECT code FROM state WHERE code = ?', [state]);
  if (!r) {
    throw unprocessable(`State '${state}' does not exist`, [
      { field: 'state', message: `State '${state}' does not exist in the state table` }
    ]);
  }
}

/** d4_cust.4gl:100-176 (query_customer): ordenado por lname; cada pagina de tamanho 1 = FETCH do cursor. */
export async function listCustomers(f: CustomerFilter, page: number, size: number): Promise<Page<Customer>> {
  const { where, params } = customerWhere(f);
  return withConnection(async (conn) => {
    const total = Number((await conn.queryOne(`SELECT COUNT(*) AS total FROM customer ${where}`, params))?.total ?? 0);
    const rows = await conn.query(
      `SELECT SKIP ? FIRST ? ${COLS} FROM customer ${where} ORDER BY lname, customer_num`,
      [(page - 1) * size, size, ...params]
    );
    return buildPage(rows.map(toCustomer), page, size, total);
  });
}

export async function getCustomer(id: number): Promise<Customer> {
  return withConnection(async (conn) => {
    const r = await conn.queryOne(`SELECT ${COLS} FROM customer WHERE customer_num = ?`, [id]);
    if (!r) throw notFound(`Customer ${id} not found`);
    return toCustomer(r);
  });
}

/** d4_cust.4gl:92-94 (input_cust): INSERT com customer_num 0 (SERIAL) e SQLCA.SQLERRD[2]. */
export async function createCustomer(b: CustomerBody): Promise<Customer> {
  return withTransaction(async (conn) => {
    await assertStateExists(conn, b.state);
    await conn.query(
      `INSERT INTO customer (customer_num, fname, lname, company, address1, address2, city, state, zipcode, phone)
       VALUES (0, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [b.fname, b.lname, b.company, b.address1, b.address2, b.city, b.state, b.zipcode, b.phone]
    );
    const id = await conn.lastSerial();
    return toCustomer((await conn.queryOne(`SELECT ${COLS} FROM customer WHERE customer_num = ?`, [id]))!);
  });
}

/** d4_cust.4gl:179-207 (update_customer). */
export async function updateCustomer(id: number, b: CustomerBody): Promise<Customer> {
  return withTransaction(async (conn) => {
    if (!(await customerExists(conn, id))) throw notFound(`Customer ${id} not found`);
    await assertStateExists(conn, b.state);
    await conn.query(
      `UPDATE customer SET fname = ?, lname = ?, company = ?, address1 = ?, address2 = ?,
              city = ?, state = ?, zipcode = ?, phone = ?
        WHERE customer_num = ?`,
      [b.fname, b.lname, b.company, b.address1, b.address2, b.city, b.state, b.zipcode, b.phone, id]
    );
    return toCustomer((await conn.queryOne(`SELECT ${COLS} FROM customer WHERE customer_num = ?`, [id]))!);
  });
}

/** RN-06 (d4_cust.4gl:221-228, delete_customer): cliente com pedidos nao pode ser excluido -> 409. */
export async function deleteCustomer(id: number): Promise<void> {
  await withTransaction(async (conn) => {
    if (!(await customerExists(conn, id))) throw notFound(`Customer ${id} not found`);
    const n = Number((await conn.queryOne('SELECT COUNT(*) AS n FROM orders WHERE customer_num = ?', [id]))?.n ?? 0);
    if (n > 0) throw conflict(`Customer ${id} has ${n} order(s) and cannot be removed`);
    await conn.query('DELETE FROM customer WHERE customer_num = ?', [id]);
  });
}
