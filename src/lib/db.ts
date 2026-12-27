import type { PoolClient } from "pg";
import { getPool } from "@/db/pool";
import { runMigrations } from "@/db/migrate";

const g = globalThis as unknown as { __dbReady?: Promise<void> };

/** ដំណើរការ migration ម្តងគត់ក្នុងមួយ process (idempotent) */
export function ensureDb(): Promise<void> {
  if (!g.__dbReady) {
    g.__dbReady = runMigrations(getPool())
      .then(() => undefined)
      .catch((e) => {
        g.__dbReady = undefined;
        throw e;
      });
  }
  return g.__dbReady;
}

export type Db = Pick<PoolClient, "query">;

export async function q<T = any>(text: string, params: any[] = [], db?: Db): Promise<T[]> {
  if (db) return (await db.query(text, params)).rows as T[];
  await ensureDb();
  return (await getPool().query(text, params)).rows as T[];
}

export async function one<T = any>(text: string, params: any[] = [], db?: Db): Promise<T | null> {
  const rows = await q<T>(text, params, db);
  return rows[0] ?? null;
}

export async function withTx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await ensureDb();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {}
    throw e;
  } finally {
    client.release();
  }
}

export async function nextDocNo(db: Db, kind: "IN" | "EX" | "TR"): Promise<string> {
  const rows = await q<{ value: number }>(
    "INSERT INTO counters (key, value) VALUES ($1, 1) ON CONFLICT (key) DO UPDATE SET value = counters.value + 1 RETURNING value",
    [kind],
    db
  );
  return `${kind}-${String(rows[0].value).padStart(6, "0")}`;
}
