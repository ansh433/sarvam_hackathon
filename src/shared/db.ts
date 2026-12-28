import { mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import pg from "pg";
import { env } from "./env.ts";
import { keepOnServer } from "./keep-on-server.ts";

const TEMPORARY_DATABASE_FOLDER = join(tmpdir(), `ho-jaye-${process.pid}`);
const TEMPORARY_DATABASE_PORT = 5432;

export const db = keepOnServer("db", () =>
  env.DATABASE_URL
    ? new pg.Pool({ connectionString: env.DATABASE_URL })
    : new pg.Pool({
        host: TEMPORARY_DATABASE_FOLDER,
        port: TEMPORARY_DATABASE_PORT,
        user: "postgres",
        database: "postgres",
        max: 1, // It answers one connection at a time.
      }),
);

/** The pool, or one connection inside a transaction. */
export type Db = pg.Pool | pg.PoolClient;

/** Runs once, before the first request. */
export async function prepareDatabase(): Promise<void> {
  if (!env.DATABASE_URL) await startTemporaryDatabase();
  await db.query(readFileSync(join(process.cwd(), "src/shared/schema.sql"), "utf8"));
}

async function startTemporaryDatabase(): Promise<void> {
  console.warn("No DATABASE_URL, so players and scores last only until this server stops.");
  mkdirSync(TEMPORARY_DATABASE_FOLDER, { recursive: true });
  // The file name Postgres clients look for in a folder.
  const path = join(TEMPORARY_DATABASE_FOLDER, `.s.PGSQL.${TEMPORARY_DATABASE_PORT}`);
  await new PGLiteSocketServer({ db: await PGlite.create(), path }).start();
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
