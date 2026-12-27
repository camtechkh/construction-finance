import { q } from "./db";
import type { Scope } from "./queries";

export type CurRow = { currency: "USD" | "KHR"; opening: number; income: number; expense: number; balance: number };

/** សមតុល្យលុយតាមរូបិយប័ណ្ណ (ដល់ថ្ងៃ `to` ឬរហូតមកដល់បច្ចុប្បន្ន) */
export async function getBalances(to?: string): Promise<CurRow[]> {
  const rows = await q<any>(
    `SELECT c.currency,
        COALESCE((SELECT SUM(opening_balance) FROM accounts WHERE currency=c.currency),0)::float AS opening,
        COALESCE((SELECT SUM(amount) FROM transactions WHERE currency=c.currency AND type='income' AND ($1::date IS NULL OR tx_date <= $1::date)),0)::float AS income,
        COALESCE((SELECT SUM(amount) FROM transactions WHERE currency=c.currency AND type='expense' AND ($1::date IS NULL OR tx_date <= $1::date)),0)::float AS expense
     FROM (VALUES ('USD'),('KHR')) AS c(currency) ORDER BY 1 DESC`,
    [to ?? null]
  );
  return rows.map((r) => ({ ...r, balance: r.opening + r.income - r.expense }));
}

export type PeriodSummary = {
  cur: { currency: "USD" | "KHR"; opening: number; income: number; expense: number; closing: number; count: number }[];
  incomeUsd: number;
  expenseUsd: number;
  count: number;
  byCategory: { type: "income" | "expense"; name: string; color: string; usd: number; count: number }[];
  byProject: { name: string; income: number; expense: number }[];
  daily: { day: string; income: number; expense: number }[];
};

/** សង្ខេបតាមចន្លោះកាលបរិច្ឆេទ សម្រាប់ទំព័របិទបញ្ជី */
export async function getPeriodSummary(from: string, to: string, scope: Scope): Promise<PeriodSummary> {
  const sc = `($3::int[] IS NULL OR t.project_id = ANY($3::int[]))`;
  const [cur, cats, projs, daily] = await Promise.all([
    q<any>(
      `SELECT c.currency,
          (COALESCE((SELECT SUM(opening_balance) FROM accounts WHERE currency=c.currency),0)
            + COALESCE((SELECT SUM(CASE WHEN type='income' THEN amount ELSE -amount END) FROM transactions WHERE currency=c.currency AND tx_date < $1::date),0))::float AS opening,
          COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount END),0)::float AS income,
          COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount END),0)::float AS expense,
          count(t.id)::int AS count
       FROM (VALUES ('USD'),('KHR')) AS c(currency)
       LEFT JOIN transactions t ON t.currency=c.currency AND t.tx_date BETWEEN $1::date AND $2::date AND ${sc}
       GROUP BY c.currency ORDER BY 1 DESC`,
      [from, to, scope]
    ),
    q<any>(
      `SELECT t.type, k.name, k.color, SUM(t.amount_usd)::float AS usd, count(*)::int AS count
       FROM transactions t JOIN categories k ON k.id=t.category_id
       WHERE t.tx_date BETWEEN $1::date AND $2::date AND ${sc} GROUP BY t.type, k.name, k.color ORDER BY t.type DESC, usd DESC`,
      [from, to, scope]
    ),
    q<any>(
      `SELECT COALESCE(p.name,'ទូទៅ') AS name,
          COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount_usd END),0)::float AS income,
          COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount_usd END),0)::float AS expense
       FROM transactions t LEFT JOIN projects p ON p.id=t.project_id
       WHERE t.tx_date BETWEEN $1::date AND $2::date AND ${sc} GROUP BY p.name ORDER BY expense DESC, income DESC`,
      [from, to, scope]
    ),
    q<any>(
      `SELECT to_char(t.tx_date,'YYYY-MM-DD') AS day,
          COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount_usd END),0)::float AS income,
          COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount_usd END),0)::float AS expense
       FROM transactions t WHERE t.tx_date BETWEEN $1::date AND $2::date AND ${sc} GROUP BY t.tx_date ORDER BY t.tx_date`,
      [from, to, scope]
    ),
  ]);
  const curRows = cur.map((r: any) => ({ ...r, closing: r.opening + r.income - r.expense }));
  return {
    cur: curRows,
    incomeUsd: cats.filter((c: any) => c.type === "income").reduce((a: number, c: any) => a + c.usd, 0),
    expenseUsd: cats.filter((c: any) => c.type === "expense").reduce((a: number, c: any) => a + c.usd, 0),
    count: curRows.reduce((a: number, r: any) => a + r.count, 0),
    byCategory: cats,
    byProject: projs,
    daily,
  };
}
