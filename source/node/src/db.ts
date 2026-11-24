import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// ibm_db: driver DRDA. Unico meio de acesso ao banco.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ibmdb = require('ibm_db');

export type Row = Record<string, any>;

/** Monta a connection string DRDA somente a partir das variaveis de ambiente. */
export function connectionString(): string {
  const env = process.env;
  const required = ['INFORMIX_HOST', 'INFORMIX_PORT', 'INFORMIX_DATABASE', 'INFORMIX_USER', 'INFORMIX_PASSWORD'];
  const missing = required.filter((k) => !env[k]);
  if (missing.length) {
    throw new Error(`Variaveis de ambiente ausentes: ${missing.join(', ')}`);
  }
  return (
    `DATABASE=${env.INFORMIX_DATABASE};HOSTNAME=${env.INFORMIX_HOST};PORT=${env.INFORMIX_PORT};` +
    `PROTOCOL=TCPIP;UID=${env.INFORMIX_USER};PWD=${env.INFORMIX_PASSWORD};`
  );
}

/** Colunas CHAR chegam com espacos a direita: remove-os de todos os valores string. */
function trimRow(row: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) out[k] = typeof v === 'string' ? v.trimEnd() : v;
  return out;
}

/** Uma conexao fisica (mesma sessao). SQL sempre parametrizado (?). */
export class Conn {
  constructor(private readonly db: any, public inTransaction = false) {}

  async query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    const safe = params.map((p) => (p === undefined ? null : p));
    const rows = (await this.db.query(sql, safe)) as Row[];
    return (rows || []).map(trimRow) as T[];
  }

  async queryOne<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows.length ? rows[0] : null;
  }

  /** Equivalente ao SQLCA.SQLERRD[2] do 4GL (d4_cust.4gl:94, d4_orders.4gl:128). */
  async lastSerial(): Promise<number> {
    const r = await this.queryOne<{ serial: number }>(
      "SELECT DBINFO('sqlca.sqlerrd1') AS serial FROM systables WHERE tabid = 1"
    );
    return Number(r?.serial ?? 0);
  }

  async begin(): Promise<void> {
    await this.db.beginTransaction();
    this.inTransaction = true;
  }

  async commit(): Promise<void> {
    await this.db.commitTransaction();
    this.inTransaction = false;
  }

  async rollback(): Promise<void> {
    await this.db.rollbackTransaction();
    this.inTransaction = false;
  }

  async close(): Promise<void> {
    await this.db.close();
  }
}

export async function withConnection<T>(fn: (conn: Conn) => Promise<T>): Promise<T> {
  const db = await ibmdb.open(connectionString());
  const conn = new Conn(db);
  try {
    return await fn(conn);
  } finally {
    await conn.close().catch(() => undefined);
  }
}

/**
 * Executa fn numa unica conexao e transacao (d4_orders.4gl:116-136: BEGIN WORK ... COMMIT WORK).
 * Qualquer erro dispara ROLLBACK e e repropagado.
 */
export async function withTransaction<T>(fn: (conn: Conn) => Promise<T>): Promise<T> {
  return withConnection(async (conn) => {
    await conn.begin();
    try {
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => undefined);
      throw err;
    }
  });
}
