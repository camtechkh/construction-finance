import { Pool, types } from "pg";

// numeric -> number, bigint -> number, date -> 'YYYY-MM-DD' (គ្មានបញ្ហា timezone)
types.setTypeParser(1700, (v) => parseFloat(v));
types.setTypeParser(20, (v) => parseInt(v, 10));
types.setTypeParser(1082, (v) => v);

const g = globalThis as unknown as { __pgPool?: Pool };

export function getPool(): Pool {
  if (!g.__pgPool) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL មិនទាន់កំណត់ទេ។ សូមបន្ថែម Neon Postgres ក្នុង Vercel ឬកំណត់ក្នុង .env.local");
    }
    const local = /localhost|127\.0\.0\.1/.test(url);
    g.__pgPool = new Pool({
      connectionString: url,
      max: Number(process.env.DB_POOL_MAX || (local ? 1 : 5)),
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 15_000,
      ssl: local || /sslmode=disable/.test(url) ? undefined : undefined,
    });
    g.__pgPool.on("error", (e) => console.error("pg pool error", e.message));
  }
  return g.__pgPool;
}
