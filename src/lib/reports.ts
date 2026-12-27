import { q, one } from "./db";
import { buildTxWhere, getSettings, scopeOf, type TxFilter } from "./queries";
import type { SessionUser } from "./auth";
import { fmtDate, monthLabel, STATUS_LABEL, TYPE_LABEL } from "./format";
import type { Permission } from "./permissions";

export type ColType = "text" | "usd" | "num" | "pct" | "date" | "int";
export type Col = { key: string; label: string; type?: ColType; align?: "left" | "right" | "center" };
export type ReportData = {
  id: string;
  title: string;
  subtitle: string;
  columns: Col[];
  rows: Record<string, any>[];
  totals?: Record<string, any>;
  notes?: string[];
};
export type ReportParams = { from?: string; to?: string; projectId?: number; accountId?: number; partyId?: number; type?: "income" | "expense" };

export const REPORT_LIST: { id: string; label: string; desc: string; filters: ("date" | "project" | "account" | "party" | "type")[]; perm?: Permission }[] = [
  { id: "projects", label: "សង្ខេបតាមគម្រោង", desc: "ចំណូល ចំណាយ សមតុល្យ និងការប្រើប្រាស់ថវិកាតាមគម្រោង", filters: ["date"] },
  { id: "categories", label: "តាមក្រុមចំណូលចំណាយ", desc: "ចំនួនទឹកប្រាក់ និងភាគរយតាមក្រុម", filters: ["date", "project", "type"] },
  { id: "monthly", label: "លំហូរប្រាក់ប្រចាំខែ", desc: "ចំណូល ចំណាយ និងសមតុល្យបូកបន្តបន្ទាប់ តាមខែ", filters: ["date", "project"] },
  { id: "budget", label: "ថវិកា ធៀបចំណាយជាក់ស្តែង", desc: "ប្រៀបធៀបថវិកាផែនការ និងចំណាយពិតតាមក្រុម", filters: ["date", "project"] },
  { id: "ledger", label: "សៀវភៅគណនីលុយ", desc: "ចលនាចូល-ចេញ និងសមតុល្យបន្តបន្ទាប់នៃគណនីមួយ", filters: ["date", "account"], perm: "account.view" },
  { id: "party", label: "ស្តេតម៉ង់អតិថិជន/អ្នកផ្គត់ផ្គង់", desc: "ប្រតិបត្តិការទាំងអស់ជាមួយភាគីណាមួយ", filters: ["date", "party"] },
];

function rangeText(p: ReportParams) {
  if (p.from && p.to) return `ពីថ្ងៃ ${fmtDate(p.from)} ដល់ ${fmtDate(p.to)}`;
  if (p.from) return `ចាប់ពីថ្ងៃ ${fmtDate(p.from)}`;
  if (p.to) return `ដល់ថ្ងៃ ${fmtDate(p.to)}`;
  return "គ្រប់ពេលវេលា";
}

export async function buildReport(id: string, p: ReportParams, user: SessionUser): Promise<ReportData> {
  const scope = scopeOf(user);
  const f: TxFilter = { from: p.from, to: p.to, projectId: p.projectId, type: p.type };
  const projectName = p.projectId ? (await one<{ name: string }>("SELECT name FROM projects WHERE id=$1", [p.projectId]))?.name : null;
  const sub = [rangeText(p), projectName ? `គម្រោង៖ ${projectName}` : scope ? "គម្រោងដែលបានចាត់តាំង" : "គ្រប់គម្រោង"].join(" · ");

  if (id === "projects") {
    const w = buildTxWhere({ from: p.from, to: p.to }, scope);
    const rows = await q<any>(
      `SELECT p.code, p.name, p.status, p.contract_value, p.budget,
              COALESCE(s.income,0) AS income, COALESCE(s.expense,0) AS expense
         FROM projects p
         LEFT JOIN (SELECT t.project_id,
                           SUM(t.amount_usd) FILTER (WHERE t.type='income') AS income,
                           SUM(t.amount_usd) FILTER (WHERE t.type='expense') AS expense
                      FROM transactions t ${w.where} GROUP BY t.project_id) s ON s.project_id=p.id
        WHERE ($${w.params.length + 1}::int[] IS NULL OR p.id = ANY($${w.params.length + 1}::int[]))
        ORDER BY p.name`,
      [...w.params, scope]
    );
    const out = rows.map((r) => ({
      ...r,
      status: STATUS_LABEL[r.status] || r.status,
      balance: r.income - r.expense,
      used: r.budget > 0 ? r.expense / r.budget : null,
    }));
    const tot = out.reduce(
      (a, r) => ({ contract_value: a.contract_value + r.contract_value, budget: a.budget + r.budget, income: a.income + r.income, expense: a.expense + r.expense }),
      { contract_value: 0, budget: 0, income: 0, expense: 0 }
    );
    return {
      id,
      title: "សង្ខេបតាមគម្រោង",
      subtitle: rangeText(p),
      columns: [
        { key: "code", label: "កូដ" },
        { key: "name", label: "គម្រោង" },
        { key: "status", label: "ស្ថានភាព" },
        { key: "contract_value", label: "តម្លៃកិច្ចសន្យា ($)", type: "usd" },
        { key: "budget", label: "ថវិកា ($)", type: "usd" },
        { key: "income", label: "ចំណូល ($)", type: "usd" },
        { key: "expense", label: "ចំណាយ ($)", type: "usd" },
        { key: "balance", label: "សមតុល្យ ($)", type: "usd" },
        { key: "used", label: "ចំណាយ/ថវិកា", type: "pct" },
      ],
      rows: out,
      totals: { name: "សរុប", ...tot, balance: tot.income - tot.expense, used: tot.budget > 0 ? tot.expense / tot.budget : null },
      notes: ["ចំណូល និងចំណាយ គិតតាមចន្លោះពេលដែលបានជ្រើសរើស។"],
    };
  }

  if (id === "categories") {
    const w = buildTxWhere(f, scope);
    const rows = await q<any>(
      `SELECT c.type, c.name, count(*)::int AS n, SUM(t.amount_usd) AS total
         FROM transactions t JOIN categories c ON c.id=t.category_id ${w.where}
        GROUP BY c.id ORDER BY c.type DESC, total DESC`,
      w.params
    );
    const sums: Record<string, number> = {};
    rows.forEach((r) => (sums[r.type] = (sums[r.type] || 0) + r.total));
    const out = rows.map((r) => ({ type: TYPE_LABEL[r.type as "income" | "expense"], name: r.name, n: r.n, total: r.total, share: sums[r.type] ? r.total / sums[r.type] : 0 }));
    return {
      id,
      title: "របាយការណ៍តាមក្រុមចំណូលចំណាយ",
      subtitle: sub,
      columns: [
        { key: "type", label: "ប្រភេទ" },
        { key: "name", label: "ក្រុម" },
        { key: "n", label: "ចំនួនប្រតិបត្តិការ", type: "int" },
        { key: "total", label: "ចំនួនទឹកប្រាក់ ($)", type: "usd" },
        { key: "share", label: "ភាគរយក្នុងប្រភេទ", type: "pct" },
      ],
      rows: out,
      totals: undefined,
      notes: [`សរុបចំណូល $${(sums.income || 0).toFixed(2)} · សរុបចំណាយ $${(sums.expense || 0).toFixed(2)} · សមតុល្យ $${((sums.income || 0) - (sums.expense || 0)).toFixed(2)}`],
    };
  }

  if (id === "monthly") {
    const w = buildTxWhere(f, scope);
    const rows = await q<any>(
      `SELECT to_char(t.tx_date,'YYYY-MM') AS m,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='income'),0) AS income,
              COALESCE(SUM(t.amount_usd) FILTER (WHERE t.type='expense'),0) AS expense
         FROM transactions t ${w.where} GROUP BY 1 ORDER BY 1`,
      w.params
    );
    let cum = 0;
    const out = rows.map((r) => {
      const net = r.income - r.expense;
      cum += net;
      return { month: monthLabel(r.m), income: r.income, expense: r.expense, net, cum };
    });
    const ti = rows.reduce((a, r) => a + r.income, 0);
    const te = rows.reduce((a, r) => a + r.expense, 0);
    return {
      id,
      title: "លំហូរប្រាក់ប្រចាំខែ",
      subtitle: sub,
      columns: [
        { key: "month", label: "ខែ" },
        { key: "income", label: "ចំណូល ($)", type: "usd" },
        { key: "expense", label: "ចំណាយ ($)", type: "usd" },
        { key: "net", label: "សមតុល្យខែ ($)", type: "usd" },
        { key: "cum", label: "សមតុល្យបូកបន្ត ($)", type: "usd" },
      ],
      rows: out,
      totals: { month: "សរុប", income: ti, expense: te, net: ti - te, cum: ti - te },
    };
  }

  if (id === "budget") {
    const w = buildTxWhere({ from: p.from, to: p.to, projectId: p.projectId, type: "expense" }, scope);
    const actual = await q<any>(`SELECT t.category_id, SUM(t.amount_usd) AS total FROM transactions t ${w.where} GROUP BY t.category_id`, w.params);
    const budgets = await q<any>(
      `SELECT b.category_id, SUM(b.amount) AS amount FROM project_budgets b
        WHERE ($1::int[] IS NULL OR b.project_id = ANY($1::int[])) ${p.projectId ? "AND b.project_id=$2" : ""} GROUP BY b.category_id`,
      p.projectId ? [scope, p.projectId] : [scope]
    );
    const cats = await q<any>("SELECT id, name FROM categories WHERE type='expense' ORDER BY sort, name");
    const aMap = new Map(actual.map((r) => [r.category_id, r.total as number]));
    const bMap = new Map(budgets.map((r) => [r.category_id, r.amount as number]));
    const out = cats
      .map((c) => {
        const b = bMap.get(c.id) ?? 0;
        const a = aMap.get(c.id) ?? 0;
        return { name: c.name, budget: b, actual: a, diff: b - a, used: b > 0 ? a / b : null };
      })
      .filter((r) => r.budget > 0 || r.actual > 0);
    const tb = out.reduce((a, r) => a + r.budget, 0);
    const ta = out.reduce((a, r) => a + r.actual, 0);
    return {
      id,
      title: "ថវិកា ធៀបចំណាយជាក់ស្តែង",
      subtitle: sub,
      columns: [
        { key: "name", label: "ក្រុមចំណាយ" },
        { key: "budget", label: "ថវិកា ($)", type: "usd" },
        { key: "actual", label: "ចំណាយជាក់ស្តែង ($)", type: "usd" },
        { key: "diff", label: "នៅសល់/លើស ($)", type: "usd" },
        { key: "used", label: "ប្រើប្រាស់", type: "pct" },
      ],
      rows: out,
      totals: { name: "សរុប", budget: tb, actual: ta, diff: tb - ta, used: tb > 0 ? ta / tb : null },
      notes: ["ថវិកាតាមក្រុម កំណត់ក្នុងទំព័រលម្អិតគម្រោង។ ចំណាយជាក់ស្តែងគិតតាមចន្លោះពេលដែលបានជ្រើសរើស។"],
    };
  }

  if (id === "ledger") {
    if (!p.accountId) return { id, title: "សៀវភៅគណនីលុយ", subtitle: "សូមជ្រើសរើសគណនី", columns: [], rows: [] };
    const acc = await one<any>("SELECT * FROM accounts WHERE id=$1", [p.accountId]);
    if (!acc) return { id, title: "សៀវភៅគណនីលុយ", subtitle: "រកមិនឃើញគណនី", columns: [], rows: [] };
    const all = await q<any>(
      `SELECT d, doc_no, descr, inflow, outflow, id FROM (
         SELECT t.tx_date AS d, t.doc_no, t.id,
                concat_ws(' · ', c.name, p.name, pa.name, t.description) AS descr,
                CASE WHEN t.type='income' THEN t.amount ELSE 0 END AS inflow,
                CASE WHEN t.type='expense' THEN t.amount ELSE 0 END AS outflow
           FROM transactions t JOIN categories c ON c.id=t.category_id
           LEFT JOIN projects p ON p.id=t.project_id LEFT JOIN parties pa ON pa.id=t.party_id
          WHERE t.account_id=$1 AND ($2::int[] IS NULL OR t.project_id = ANY($2::int[]))
         UNION ALL
         SELECT tr.tx_date, tr.doc_no, tr.id, 'ផ្ទេរមកពី ' || fa.name || COALESCE(' · ' || tr.note,''), tr.to_amount, 0
           FROM transfers tr JOIN accounts fa ON fa.id=tr.from_account_id WHERE tr.to_account_id=$1
         UNION ALL
         SELECT tr.tx_date, tr.doc_no, tr.id, 'ផ្ទេរទៅ ' || ta.name || COALESCE(' · ' || tr.note,''), 0, tr.from_amount
           FROM transfers tr JOIN accounts ta ON ta.id=tr.to_account_id WHERE tr.from_account_id=$1
       ) x ORDER BY d, doc_no`,
      [p.accountId, scope]
    );
    let bal = acc.opening_balance as number;
    const rows: any[] = [];
    let inSum = 0,
      outSum = 0;
    const before = p.from ?? "0000-00-00";
    for (const r of all) {
      if (r.d < before) {
        bal += r.inflow - r.outflow;
        continue;
      }
      if (p.to && r.d > p.to) continue;
      bal += r.inflow - r.outflow;
      inSum += r.inflow;
      outSum += r.outflow;
      rows.push({ date: r.d, doc_no: r.doc_no, descr: r.descr, inflow: r.inflow || null, outflow: r.outflow || null, balance: bal });
    }
    // សមតុល្យដើមគ្រា
    let opening = acc.opening_balance as number;
    for (const r of all) if (r.d < before) opening += r.inflow - r.outflow;
    rows.unshift({ date: p.from ?? "", doc_no: "", descr: "សមតុល្យដើមគ្រា", inflow: null, outflow: null, balance: opening });
    const sym = acc.currency === "KHR" ? "៛" : "$";
    return {
      id,
      title: `សៀវភៅគណនី៖ ${acc.name} (${acc.currency})`,
      subtitle: rangeText(p),
      columns: [
        { key: "date", label: "ថ្ងៃ", type: "date" },
        { key: "doc_no", label: "លេខឯកសារ" },
        { key: "descr", label: "បរិយាយ" },
        { key: "inflow", label: `ចូល (${sym})`, type: "num" },
        { key: "outflow", label: `ចេញ (${sym})`, type: "num" },
        { key: "balance", label: `សមតុល្យ (${sym})`, type: "num" },
      ],
      rows,
      totals: { descr: "សរុបក្នុងគ្រា", inflow: inSum, outflow: outSum, balance: bal },
    };
  }

  if (id === "party") {
    if (!p.partyId) return { id, title: "ស្តេតម៉ង់ភាគី", subtitle: "សូមជ្រើសរើសភាគី", columns: [], rows: [] };
    const party = await one<any>("SELECT name FROM parties WHERE id=$1", [p.partyId]);
    const w = buildTxWhere({ from: p.from, to: p.to, partyId: p.partyId }, scope);
    const rows = await q<any>(
      `SELECT t.tx_date AS date, t.doc_no, p.name AS project, c.name AS category, t.type, t.reference, t.description,
              CASE WHEN t.type='income' THEN t.amount_usd END AS income, CASE WHEN t.type='expense' THEN t.amount_usd END AS expense
         FROM transactions t LEFT JOIN projects p ON p.id=t.project_id JOIN categories c ON c.id=t.category_id ${w.where}
        ORDER BY t.tx_date, t.id`,
      w.params
    );
    const ti = rows.reduce((a, r) => a + (r.income || 0), 0);
    const te = rows.reduce((a, r) => a + (r.expense || 0), 0);
    return {
      id,
      title: `ស្តេតម៉ង់៖ ${party?.name ?? ""}`,
      subtitle: rangeText(p),
      columns: [
        { key: "date", label: "ថ្ងៃ", type: "date" },
        { key: "doc_no", label: "លេខឯកសារ" },
        { key: "project", label: "គម្រោង" },
        { key: "category", label: "ក្រុម" },
        { key: "reference", label: "លេខវិក្កយបត្រ" },
        { key: "description", label: "កំណត់ចំណាំ" },
        { key: "income", label: "ចំណូល ($)", type: "usd" },
        { key: "expense", label: "ចំណាយ ($)", type: "usd" },
      ],
      rows,
      totals: { description: "សរុប", income: ti, expense: te },
    };
  }
  throw new Error("Unknown report");
}

export async function companyHeader() {
  const s = await getSettings();
  return { name: s.company_name || "", address: s.company_address || "", phone: s.company_phone || "", email: s.company_email || "", logo: s.company_logo || "", footer: s.report_footer || "" };
}
