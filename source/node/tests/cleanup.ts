import { withConnection } from '../src/db';

/**
 * Remove SOMENTE o que os proprios testes criaram, na ordem items -> orders -> customer.
 * Pedidos dos clientes rastreados (criados via API pelo teste) tambem sao removidos.
 */
export class Cleanup {
  private orders = new Set<number>();
  private customers = new Set<number>();
  private stocks = new Map<string, [number, string]>();

  order(n: number): void { this.orders.add(n); }
  customer(n: number): void { this.customers.add(n); }
  stock(stockNum: number, manuCode: string): void { this.stocks.set(`${stockNum}/${manuCode}`, [stockNum, manuCode]); }

  async run(): Promise<void> {
    if (!this.orders.size && !this.customers.size && !this.stocks.size) return;
    await withConnection(async (conn) => {
      for (const c of this.customers) {
        const rows = await conn.query<{ order_num: number }>('SELECT order_num FROM orders WHERE customer_num = ?', [c]);
        rows.forEach((r) => this.orders.add(Number(r.order_num)));
      }
      for (const o of this.orders) await conn.query('DELETE FROM items WHERE order_num = ?', [o]);
      for (const o of this.orders) await conn.query('DELETE FROM orders WHERE order_num = ?', [o]);
      for (const c of this.customers) await conn.query('DELETE FROM customer WHERE customer_num = ?', [c]);
      for (const [n, m] of this.stocks.values()) await conn.query('DELETE FROM stock WHERE stock_num = ? AND manu_code = ?', [n, m]);
    });
    this.orders.clear();
    this.customers.clear();
    this.stocks.clear();
  }
}
