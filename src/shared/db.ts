import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { env } from "./env.ts";
import { keepOnServer } from "./keep-on-server.ts";

export const db = keepOnServer("db", () => new pg.Pool({ connectionString: env.DATABASE_URL }));

/** The pool, or one connection inside a transaction. */
export type Db = pg.Pool | pg.PoolClient;

export async function createTablesIfMissing(): Promise<void> {
  await db.query(readFileSync(join(process.cwd(), "src/shared/schema.sql"), "utf8"));
}

export async function inTransaction<T>(work: (tx: pg.PoolClient) => Promise<T>): Promise<T> {
  const tx = await db.connect();
  try {
    await tx.query("begin");
    const outcome = await work(tx);
    await tx.query("commit");
    return outcome;
  } catch (error) {
    await tx.query("rollback");
    throw error;
  } finally {
    tx.release();
  }
}
