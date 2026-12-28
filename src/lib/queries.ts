import { q, one } from "./db";
import type { SessionUser } from "./auth";
import { today } from "./format";

export type Scope = number[] | null;
export const scopeOf = (u: SessionUser): Scope => u.projectIds;

/* ------------------------------ settings & rates ------------------------------ */
const memo = globalThis as unknown as { __cfSettings?: { at: number; v: Record<string, string> }; __cfRate?: { at: number; day: string; v: number } };
const TTL = 30_000;
/** សម្អាត cache ក្រោយកែការកំណត់/អត្រា (ក្នុង instance ដដែល) */
export function clearSettingsCache() {
  memo.__cfSettings = undefined;
  memo.__cfRate = undefined;
}
export async function getSettings(): Promise<Record<string, string>> {
  const c = memo.__cfSettings;
  if (c && Date.now() - c.at < TTL) return c.v;
  const rows = await q<{ key: string; value: string }>("SELECT key, value FROM settings WHERE key <> 'company_logo_data'");
  const v = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  memo.__cfSettings = { at: Date.now(), v };
  return v;
}
export async function getCurrentRate(): Promise<number> {
  const c = memo.__cfRate;
  if (c && c.day === today() && Date.now() - c.at < TTL) return c.v;
  const v = await loadRate();
  memo.__cfRate = { at: Date.now(), day: today(), v };
  return v;
}
async function loadRate(): Promise<number> {
  const r = await one<{ khr_per_usd: number }>("SELECT khr_per_usd FROM exchange_rates WHERE rate_date <= $1 ORDER BY rate_date DESC LIMIT 1", [today()]);
  if (r) return r.khr_per_usd;
  const any = await one<{ khr_per_usd: number }>("SELECT khr_per_usd FROM exchange_rates ORDER BY rate_date DESC LIMIT 1");
  return any?.khr_per_usd ?? 4100;
}

/* ------------------------------ lookups ------------------------------ */
export type Lookups = {
  projects: { id: number; name: string; code: string | null; status: string }[];
  categories: { id: number; type: "income" | "expense"; name: string; color: string; active: boolean }[];
  parties: { id: number; name: string; type: string; active: boolean }[];
};
export async function getLookups(user: SessionUser): Promise<Lookups> {
  const scope = scopeOf(user);
  const [projects, categories, parties] = await Promise.all([
    q("SELECT id, name, code, status FROM projects WHERE ($1::int[] IS NULL OR id = ANY($1::int[])) ORDER BY (status IN ('completed','cancelled')), name", [scope]),
    q("SELECT id, type, name, color, active FROM categories ORDER BY type DESC, sort, name"),
    q("SELECT id, name, type, active FROM parties ORDER BY active DESC, name"),
  ]);
  return { projects, categories, parties } as Lookups;
}

/** ឈ្មោះគណនីអ្នកផ្ញើ/អ្នកទទួល ដែលធ្លាប់បានកត់ (សម្រាប់ជម្រើសស្វ័យប្រវត្តិ និង filter) */
export async function getTxNames(): Promise<{ senders: string[]; receivers: string[] }> {
  const r = await one<{ senders: string[]; receivers: string[] }>(
    `SELECT ARRAY(SELECT sender FROM transactions WHERE sender IS NOT NULL AND sender <> '' GROUP BY sender ORDER BY max(id) DESC LIMIT 300) AS senders,
            ARRAY(SELECT receiver FROM transactions WHERE receiver IS NOT NULL AND receiver <> '' GROUP BY receiver ORDER BY max(id) DESC LIMIT 300) AS receivers`
  );
  return { senders: [...(r?.senders ?? [])].sort((a, b) => a.localeCompare(b)), receivers: [...(r?.receivers ?? [])].sort((a, b) => a.localeCompare(b)) };
}

/* ------------------------------ transactions ------------------------------ */
export type TxFilter = {
  from?: string;
  to?: string;
  projectId?: number;
  type?: "income" | "expense";
  categoryId?: number;
  accountId?: number;
  partyId?: number;
  currency?: string;
  sender?: string;
  receiver?: string;
  q?: string;
};

export function buildTxWhere(f: TxFilter, scope: Scope, startIndex = 1, alias = "t") {
  const conds: string[] = [];
  const params: any[] = [];
  const add = (sql: string, v: any) => {
    params.push(v);
    conds.push(sql.replace("$#", "$" + (startIndex + params.length - 1)));
  };
  if (scope !== null) add(`${alias}.project_id = ANY($#::int[])`, scope);
  if (f.from) add(`${alias}.tx_date >= $#::date`, f.from);
  if (f.to) add(`${alias}.tx_date <= $#::date`, f.to);
  if (f.projectId) add(`${alias}.project_id = $#`, f.projectId);
  if (f.type) add(`${alias}.type = $#`, f.type);
  if (f.categoryId) add(`${alias}.category_id = $#`, f.categoryId);
  if (f.accountId) add(`${alias}.account_id = $#`, f.accountId);
  if (f.partyId) add(`${alias}.party_id = $#`, f.partyId);
  if (f.currency) add(`${alias}.currency = $#`, f.currency);
  if (f.sender) add(`${alias}.sender = $#`, f.sender);
  if (f.receiver) add(`${alias}.receiver = $#`, f.receiver);
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
    params.push(like);
    const i = startIndex + params.length - 1;
    conds.push(`(${alias}.description ILIKE $${i} OR ${alias}.reference ILIKE $${i} OR ${alias}.doc_no ILIKE $${i} OR ${alias}.sender ILIKE $${i} OR ${alias}.receiver ILIKE $${i})`);
  }
  return { where: conds.length ? "WHERE " + conds.join(" AND ") : "", params };
}

export type TxRow = {
  id: number;
  doc_no: string;
  tx_date: string;
  type: "income" | "expense";
  project_id: number | null;
  project_name: string | null;
  category_id: number;
  category_name: string;
  category_color: string;
  party_id: number | null;
  party_name: string | null;
  currency: "USD" | "KHR";
  amount: number;
  rate: number;
  amount_usd: number;
  reference: string | null;
  sender: string | null;
  receiver: string | null;
  description: string | null;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
};

const TX_SELECT = `
  SELECT t.id, t.doc_no, t.tx_date, t.type, t.project_id, p.name AS project_name,
         t.category_id, c.name AS category_name, c.color AS category_color,
         t.party_id, pa.name AS party_name,
         t.currency, t.amount, t.rate, t.amount_usd, t.reference, t.sender, t.receiver, t.description,
         t.created_by, u.name AS created_by_name, t.created_at
    FROM transactions t
    LEFT JOIN projects p ON p.id = t.project_id
    JOIN categories c ON c.id = t.category_id
    LEFT JOIN parties pa ON pa.id = t.party_id
    LEFT JOIN users u ON u.id = t.created_by`;

export async function listTransactions(f: TxFilter, scope: Scope, page = 1, size = 25) {
  const { where, params } = buildTxWhere(f, scope);
  const [rows, tot] = await Promise.all([
    q<TxRow>(`${TX_SELECT} ${where} ORDER BY t.tx_date DESC, t.id DESC LIMIT ${size} OFFSET ${(page - 1) * size}`, params),
    one<{ n: number; income: number; expense: number }>(
      `SELECT count(*)::int AS n,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='income'),0) AS income,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='expense'),0) AS expense
         FROM transactions t ${where}`,
      params
    ),
  ]);
  return { rows, total: tot?.n ?? 0, income: tot?.income ?? 0, expense: tot?.expense ?? 0 };
}

export async function allTransactions(f: TxFilter, scope: Scope, limit = 20000) {
  const { where, params } = buildTxWhere(f, scope);
  return q<TxRow>(`${TX_SELECT} ${where} ORDER BY t.tx_date DESC, t.id DESC LIMIT ${limit}`, params);
}

export async function getTransaction(id: number): Promise<TxRow | null> {
  return one<TxRow>(`${TX_SELECT} WHERE t.id = $1`, [id]);
}

/* ------------------------------ accounts ------------------------------ */
export type AccountRow = {
  id: number;
  name: string;
  type: string;
  currency: "USD" | "KHR";
  opening_balance: number;
  active: boolean;
  note: string | null;
  income: number;
  expense: number;
  transfer_in: number;
  transfer_out: number;
  balance: number;
  tx_count: number;
};
export async function getAccountsWithBalances(): Promise<AccountRow[]> {
  return q<AccountRow>(`
    SELECT a.id, a.name, a.type, a.currency, a.opening_balance, a.active, a.note,
      COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='income'),0) AS income,
      COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='expense'),0) AS expense,
      COALESCE((SELECT SUM(to_amount) FROM transfers WHERE to_account_id=a.id),0) AS transfer_in,
      COALESCE((SELECT SUM(from_amount) FROM transfers WHERE from_account_id=a.id),0) AS transfer_out,
      a.opening_balance
        + COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='income'),0)
        - COALESCE((SELECT SUM(amount) FROM transactions WHERE account_id=a.id AND type='expense'),0)
        + COALESCE((SELECT SUM(to_amount) FROM transfers WHERE to_account_id=a.id),0)
        - COALESCE((SELECT SUM(from_amount) FROM transfers WHERE from_account_id=a.id),0) AS balance,
      (SELECT count(*)::int FROM transactions WHERE account_id=a.id) AS tx_count
    FROM accounts a ORDER BY a.active DESC, a.id`);
}

/* ------------------------------ projects ------------------------------ */
export type ProjectRow = {
  id: number;
  code: string | null;
  name: string;
  client_name: string | null;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  budget: number;
  contract_value: number;
  notes: string | null;
  income: number;
  expense: number;
  tx_count: number;
};
export async function listProjects(scope: Scope): Promise<ProjectRow[]> {
  return q<ProjectRow>(
    `SELECT p.*, COALESCE(s.income,0) AS income, COALESCE(s.expense,0) AS expense, COALESCE(s.n,0)::int AS tx_count
       FROM projects p
       LEFT JOIN (SELECT project_id,
                         SUM(amount_usd) FILTER (WHERE type='income') AS income,
                         SUM(amount_usd) FILTER (WHERE type='expense') AS expense,
                         count(*) AS n
                    FROM transactions GROUP BY project_id) s ON s.project_id = p.id
      WHERE ($1::int[] IS NULL OR p.id = ANY($1::int[]))
      ORDER BY (p.status IN ('completed','cancelled')), p.name`,
    [scope]
  );
}
export async function getProject(id: number, scope: Scope): Promise<ProjectRow | null> {
  const rows = await listProjects(scope);
  return rows.find((r) => r.id === id) ?? null;
}
export async function getProjectBudgets(projectId: number) {
  return q<{ category_id: number; category_name: string; color: string; budget: number; actual: number }>(
    `SELECT c.id AS category_id, c.name AS category_name, c.color,
            COALESCE(b.amount,0) AS budget,
            COALESCE((SELECT SUM(amount_usd) FROM transactions t WHERE t.project_id=$1 AND t.category_id=c.id AND t.type='expense'),0) AS actual
       FROM categories c
       LEFT JOIN project_budgets b ON b.category_id=c.id AND b.project_id=$1
      WHERE c.type='expense' AND (c.active OR b.amount IS NOT NULL OR EXISTS (SELECT 1 FROM transactions t WHERE t.project_id=$1 AND t.category_id=c.id))
      ORDER BY c.sort, c.name`,
    [projectId]
  );
}

/* ------------------------------ dashboard ------------------------------ */
export async function getDashboard(f: TxFilter, scope: Scope) {
  const { where, params } = buildTxWhere(f, scope);
  const filterNoProject: TxFilter = { ...f, projectId: undefined };
  const np = buildTxWhere(filterNoProject, scope);

  const [totals, monthly, byCategory, byProject, recent, budgetRow] = await Promise.all([
    one<{ income: number; expense: number; n: number }>(
      `SELECT COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='income'),0) AS income,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='expense'),0) AS expense, count(*)::int AS n
         FROM transactions t ${where}`,
      params
    ),
    q<{ m: string; income: number; expense: number }>(
      `SELECT to_char(t.tx_date,'YYYY-MM') AS m,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='income'),0) AS income,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='expense'),0) AS expense
         FROM transactions t ${where} GROUP BY 1 ORDER BY 1`,
      params
    ),
    q<{ type: string; name: string; color: string; total: number }>(
      `SELECT c.type, c.name, c.color, SUM(t.amount_usd) AS total
         FROM transactions t JOIN categories c ON c.id=t.category_id ${where}
        GROUP BY c.id ORDER BY total DESC`,
      params
    ),
    q<any>(
      `SELECT p.id, p.name, p.status, p.budget, p.contract_value,
              COALESCE(s.income,0) AS income, COALESCE(s.expense,0) AS expense,
              COALESCE(a.expense_all,0) AS expense_all
         FROM projects p
         LEFT JOIN (SELECT t.project_id,
                           SUM(t.amount_usd) FILTER (WHERE t.type='income') AS income,
                           SUM(t.amount_usd) FILTER (WHERE t.type='expense') AS expense
                      FROM transactions t ${np.where} GROUP BY t.project_id) s ON s.project_id=p.id
         LEFT JOIN (SELECT project_id, SUM(amount_usd) AS expense_all FROM transactions WHERE type='expense' GROUP BY project_id) a ON a.project_id=p.id
        WHERE ($${np.params.length + 1}::int[] IS NULL OR p.id = ANY($${np.params.length + 1}::int[]))
          ${f.projectId ? `AND p.id = $${np.params.length + 2}` : ""}
        ORDER BY (p.status IN ('completed','cancelled')), p.name`,
      [...np.params, scope, ...(f.projectId ? [f.projectId] : [])]
    ),
    q<TxRow>(`${TX_SELECT} ${where} ORDER BY t.tx_date DESC, t.id DESC LIMIT 8`, params),
    one<{ budget: number; expense_all: number }>(
      `SELECT COALESCE(SUM(p.budget),0) AS budget,
              COALESCE(SUM((SELECT SUM(amount_usd) FROM transactions t WHERE t.project_id=p.id AND t.type='expense')),0) AS expense_all
         FROM projects p
        WHERE p.status NOT IN ('cancelled') AND ($1::int[] IS NULL OR p.id = ANY($1::int[])) ${f.projectId ? "AND p.id = $2" : ""}`,
      f.projectId ? [scope, f.projectId] : [scope]
    ),
  ]);
  return { totals: totals!, monthly, byCategory, byProject, recent, budget: budgetRow! };
}
