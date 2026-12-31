import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";
import { opcoes } from "./opcoes";

const g = globalThis as unknown as { __pool?: pg.Pool };
function abre() {
  const p = new pg.Pool(opcoes(process.env.DATABASE_URL));
  p.on("error", (e) => console.error("conexão ociosa caiu", e.message)); // sem isto, uma queda do banco derrubaria o processo
  attachDatabasePool(p); // na Vercel, fecha as conexões ociosas antes de a instância ser suspensa; fora dela não faz nada
  return p;
}
export const pool = (g.__pool ??= abre());

export async function transacao<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  let quebrada: Error | undefined;
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch((f: Error) => { quebrada = f; });
    throw e;
  } finally {
    c.release(quebrada); // sem ROLLBACK confirmado a conexão é descartada, e o banco desfaz a transação
  }
}
