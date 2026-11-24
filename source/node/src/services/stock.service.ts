import { Conn, withConnection, withTransaction } from '../db';
import { conflict, notFound, unprocessable } from '../errors';
import { StockBody, StockCreateBody } from '../schemas';
import { Page, buildPage } from './customer.service';

export interface StockItem {
  stockNum: number;
  manuCode: string;
  manuName: string | null;
  description: string | null;
  unitPrice: number;
  unit: string | null;
  unitDescr: string | null;
}

const toStock = (r: Record<string, any>): StockItem => ({
  stockNum: Number(r.stock_num),
  manuCode: r.manu_code,
  manuName: r.manu_name ?? null,
  description: r.description ?? null,
  unitPrice: Number(r.unit_price),
  unit: r.unit ?? null,
  unitDescr: r.unit_descr ?? null
});

const COLS = 's.stock_num, s.manu_code, m.manu_name, s.description, s.unit_price, s.unit, s.unit_descr';
const FROM = 'FROM stock s, manufact m WHERE s.manu_code = m.manu_code';

/** d4_main.4gl:104-120 (get_stocks) / d4_orders.4gl:218-231 (get_stock): catalogo para escolha de item. */
export async function listStock(
  f: { stockNum?: number; description?: string; manuCode?: string },
  page: number,
  size: number
): Promise<Page<StockItem>> {
  let cond = '';
  const params: unknown[] = [];
  if (f.stockNum !== undefined) {
    cond += ' AND s.stock_num = ?';
    params.push(f.stockNum);
  }
  if (f.description) {
    cond += ' AND UPPER(s.description) LIKE ?';
    params.push(`%${f.description.toUpperCase()}%`);
  }
  if (f.manuCode) {
    cond += ' AND s.manu_code = ?';
    params.push(f.manuCode.toUpperCase());
  }
  return withConnection(async (conn) => {
    const total = Number((await conn.queryOne(`SELECT COUNT(*) AS total ${FROM}${cond}`, params))?.total ?? 0);
    const rows = await conn.query(
      `SELECT SKIP ? FIRST ? ${COLS} ${FROM}${cond} ORDER BY s.stock_num, s.manu_code`,
      [(page - 1) * size, size, ...params]
    );
    return buildPage(rows.map(toStock), page, size, total);
  });
}

/** Todos os itens (sem paginar) para o relatorio Stock-list. */
export async function listStockAll(f: { stockNum?: number; description?: string; manuCode?: string }): Promise<StockItem[]> {
  const r = await listStock(f, 1, 100000);
  return r.content;
}

/** d4_orders.4gl:303-323 (get_item): lookup exato pela chave (stock_num, manu_code). */
export async function getStockItem(stockNum: number, manuCode: string): Promise<StockItem> {
  return withConnection(async (conn) => {
    const r = await conn.queryOne(`SELECT ${COLS} ${FROM} AND s.stock_num = ? AND s.manu_code = ?`, [
      stockNum,
      manuCode
    ]);
    if (!r) throw notFound(`Stock item ${stockNum}/${manuCode} not found`);
    return toStock(r);
  });
}

/** d4_main.4gl:88-101 (get_states) / d4_cust.4gl:260-283 (statehelp): lista de estados ordenada por nome. */
export async function listStates(): Promise<{ code: string; name: string | null }[]> {
  return withConnection(async (conn) => {
    const rows = await conn.query('SELECT code, sname FROM state ORDER BY sname');
    return rows.map((r) => ({ code: r.code, name: r.sname ?? null }));
  });
}

// ---------------------------------------------------------------------------
// d4_stock.4gl: add_stock / query_stock / update_stock / delete_stock eram stubs
// ("This option has not been implemented"). As regras abaixo sao NOVAS (sem origem 4GL).
// ---------------------------------------------------------------------------

async function fetchStock(conn: Conn, stockNum: number, manuCode: string): Promise<StockItem | null> {
  const r = await conn.queryOne(`SELECT ${COLS} ${FROM} AND s.stock_num = ? AND s.manu_code = ?`, [stockNum, manuCode]);
  return r ? toStock(r) : null;
}

/** Add-stock: fabricante deve existir em manufact (422); chave (stock_num, manu_code) unica (409). */
export async function createStock(b: StockCreateBody): Promise<StockItem> {
  return withTransaction(async (conn) => {
    if (!(await conn.queryOne('SELECT manu_code FROM manufact WHERE manu_code = ?', [b.manuCode]))) {
      throw unprocessable(`Manufacturer '${b.manuCode}' does not exist`, [
        { field: 'manuCode', message: `Manufacturer '${b.manuCode}' does not exist in the manufact table` }
      ]);
    }
    if (await fetchStock(conn, b.stockNum, b.manuCode)) {
      throw conflict(`Stock item ${b.stockNum}/${b.manuCode} already exists`);
    }
    await conn.query(
      'INSERT INTO stock (stock_num, manu_code, description, unit_price, unit, unit_descr) VALUES (?, ?, ?, ?, ?, ?)',
      [b.stockNum, b.manuCode, b.description, b.unitPrice, b.unit, b.unitDescr]
    );
    return (await fetchStock(conn, b.stockNum, b.manuCode))!;
  });
}

/** Update-stock: a chave nao muda; inexistente -> 404. */
export async function updateStock(stockNum: number, manuCode: string, b: StockBody): Promise<StockItem> {
  return withTransaction(async (conn) => {
    if (!(await fetchStock(conn, stockNum, manuCode))) throw notFound(`Stock item ${stockNum}/${manuCode} not found`);
    await conn.query(
      'UPDATE stock SET description = ?, unit_price = ?, unit = ?, unit_descr = ? WHERE stock_num = ? AND manu_code = ?',
      [b.description, b.unitPrice, b.unit, b.unitDescr, stockNum, manuCode]
    );
    return (await fetchStock(conn, stockNum, manuCode))!;
  });
}

/** Delete-stock: item referenciado por pedidos nao pode ser excluido (409), como RN-06 para clientes. */
export async function deleteStock(stockNum: number, manuCode: string): Promise<void> {
  await withTransaction(async (conn) => {
    if (!(await fetchStock(conn, stockNum, manuCode))) throw notFound(`Stock item ${stockNum}/${manuCode} not found`);
    const n = Number(
      (await conn.queryOne('SELECT COUNT(*) AS n FROM items WHERE stock_num = ? AND manu_code = ?', [stockNum, manuCode]))?.n ?? 0
    );
    if (n > 0) throw conflict(`Stock item ${stockNum}/${manuCode} is used by ${n} order item(s) and cannot be removed`);
    await conn.query('DELETE FROM stock WHERE stock_num = ? AND manu_code = ?', [stockNum, manuCode]);
  });
}

/** Fabricantes (tabela manufact) para o Add-stock. */
export async function listManufacturers(): Promise<{ manuCode: string; manuName: string | null }[]> {
  return withConnection(async (conn) => {
    const rows = await conn.query('SELECT manu_code, manu_name FROM manufact ORDER BY manu_name');
    return rows.map((r) => ({ manuCode: r.manu_code, manuName: r.manu_name ?? null }));
  });
}
