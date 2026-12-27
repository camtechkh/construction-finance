"use server";
import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { ActionError, run } from "@/lib/action";
import { audit, guard, verifyPassword } from "@/lib/auth";
import { nextDocNo, one, q, withTx } from "@/lib/db";
import { getCurrentRate } from "@/lib/queries";
import { toUSD } from "@/lib/format";

function cellText(v: any): string {
  if (v == null) return "";
  if (typeof v === "object") {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if ("text" in v) return String(v.text ?? "").trim();
    if ("result" in v) return cellText(v.result);
    if ("richText" in v) return (v.richText as any[]).map((r) => r.text).join("").trim();
  }
  return String(v).trim();
}
function cellNum(v: any): number | null {
  if (v == null || v === "") return null;
  if (typeof v === "object" && "result" in v) return cellNum(v.result);
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[,$៛\s]/g, ""));
  return Number.isFinite(n) ? n : null;
}
function cellDate(v: any): string | null {
  if (v == null || v === "") return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  if (typeof v === "number") {
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const s = String(v).trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

const HEAD: Record<string, string[]> = {
  date: ["ថ្ងៃ", "date", "ថ្ងៃខែ"],
  ref: ["លេខវិក្កយបត្រ", "វិក្កយបត្រ", "reference", "invoice"],
  project: ["គម្រោង", "project"],
  type: ["ប្រភេទ", "type"],
  category: ["ក្រុម", "category"],
  currency: ["រូបិយប័ណ្ណ", "currency"],
  amount: ["ចំនួន", "amount"],
  rate: ["អត្រា", "rate"],
  note: ["កំណត់ចំណាំ", "ចំណាំ", "note", "description"],
};

export async function importExcelAction(formData: FormData) {
  return run(async () => {
    const user = await guard("data.import");
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new ActionError("សូមជ្រើសរើសឯកសារ Excel (.xlsx)");
    if (file.size > 8 * 1024 * 1024) throw new ActionError("ឯកសារធំពេក (អតិបរមា 8MB)");
    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.load(await file.arrayBuffer());
    } catch {
      throw new ActionError("មិនអាចអានឯកសារបានទេ សូមប្រើទ្រង់ទ្រាយ .xlsx");
    }
    const ws = wb.getWorksheet("ប្រតិបត្តិការ") || wb.worksheets[0];
    if (!ws) throw new ActionError("រកមិនឃើញសន្លឹកទិន្នន័យ");

    // រកជួរ header
    const headers = new Map<string, number>();
    ws.getRow(1).eachCell((cell, col) => {
      const t = cellText(cell.value).toLowerCase();
      for (const [key, names] of Object.entries(HEAD)) {
        if (headers.has(key)) continue;
        if (names.some((n) => t === n.toLowerCase() || t.startsWith(n.toLowerCase()))) headers.set(key, col);
      }
    });
    for (const need of ["date", "type", "category", "amount"]) {
      if (!headers.has(need)) throw new ActionError("ជួរក្បាលតារាង (Header) មិនត្រឹមត្រូវ។ ត្រូវមានយ៉ាងតិច៖ ថ្ងៃ, ប្រភេទ, ក្រុម, ចំនួន");
    }
    const get = (row: ExcelJS.Row, key: string) => (headers.has(key) ? row.getCell(headers.get(key)!).value : null);

    const defaultRate = await getCurrentRate();
    const result = await withTx(async (c) => {
      const projects = new Map<string, number>((await q<any>("SELECT id, name FROM projects", [], c)).map((r) => [r.name, r.id]));
      const cats = new Map<string, number>((await q<any>("SELECT id, type, name FROM categories", [], c)).map((r) => [`${r.type}|${r.name}`, r.id]));
      const accounts = await q<any>("SELECT id, currency, type FROM accounts WHERE active ORDER BY (type='cash') DESC, id", [], c);
      const accFor = (cur: string) => accounts.find((a) => a.currency === cur)?.id as number | undefined;
      let ok = 0;
      const errors: string[] = [];
      const last = Math.min(ws.rowCount, 5001);
      for (let r = 2; r <= last; r++) {
        const row = ws.getRow(r);
        const amount = cellNum(get(row, "amount"));
        const typeTxt = cellText(get(row, "type"));
        if (amount == null && !typeTxt) continue;
        const rowErr = (m: string) => errors.push(`ជួរទី ${r}: ${m}`);
        const date = cellDate(get(row, "date"));
        if (!date) { rowErr("ថ្ងៃមិនត្រឹមត្រូវ"); continue; }
        if (amount == null || amount <= 0) { rowErr("ចំនួនទឹកប្រាក់មិនត្រឹមត្រូវ"); continue; }
        const type = /ចំណូល|income/i.test(typeTxt) ? "income" : /ចំណាយ|expense/i.test(typeTxt) ? "expense" : null;
        if (!type) { rowErr("ប្រភេទត្រូវតែជា «ចំណូល» ឬ «ចំណាយ»"); continue; }
        const catName = cellText(get(row, "category")) || (type === "income" ? "ចំណូលផ្សេងៗ" : "ផ្សេងៗ");
        let catId = cats.get(`${type}|${catName}`);
        if (!catId) {
          const nr = await q<{ id: number }>(
            "INSERT INTO categories (type,name,color,sort) VALUES ($1,$2,'#64748b',(SELECT COALESCE(MAX(sort),0)+1 FROM categories)) RETURNING id",
            [type, catName.slice(0, 80)],
            c
          );
          catId = nr[0].id;
          cats.set(`${type}|${catName}`, catId);
        }
        const projName = cellText(get(row, "project"));
        let projectId: number | null = null;
        if (projName) {
          projectId = projects.get(projName) ?? null;
          if (!projectId) {
            const pr = await q<{ id: number }>("INSERT INTO projects (name, status) VALUES ($1,'active') RETURNING id", [projName.slice(0, 150)], c);
            projectId = pr[0].id;
            projects.set(projName, projectId);
          }
        }
        const currency = /khr|៛|riel|រៀល/i.test(cellText(get(row, "currency"))) ? "KHR" : "USD";
        const accountId = accFor(currency);
        if (!accountId) { rowErr(`មិនមានគណនីលុយ ${currency} ដំណើរការ`); continue; }
        const rate = cellNum(get(row, "rate")) || defaultRate;
        const usd = toUSD(amount, currency, rate);
        if (usd <= 0) { rowErr("ចំនួនទឹកប្រាក់តូចពេក"); continue; }
        const docNo = await nextDocNo(c, type === "income" ? "IN" : "EX");
        await q(
          `INSERT INTO transactions (doc_no, tx_date, type, project_id, category_id, account_id, currency, amount, rate, amount_usd, reference, description, created_by, updated_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)`,
          [docNo, date, type, projectId, catId, accountId, currency, amount, rate, usd, cellText(get(row, "ref")).slice(0, 100) || null, cellText(get(row, "note")).slice(0, 500) || null, user.id],
          c
        );
        ok++;
      }
      return { ok, errors: errors.slice(0, 30), errorCount: errors.length };
    });
    await audit(user, "import_excel", "transaction", null, `${file.name}: នាំចូល ${result.ok} ជួរ, កំហុស ${result.errorCount}`);
    revalidatePath("/", "layout");
    return result;
  });
}

export async function resetTransactionsAction(password: string, confirmText: string) {
  return run(async () => {
    const user = await guard("settings.manage");
    if (confirmText.trim() !== "លុបទាំងអស់") throw new ActionError("សូមវាយពាក្យ «លុបទាំងអស់» ដើម្បីបញ្ជាក់");
    const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=$1", [user.id]);
    if (!row || !(await verifyPassword(password, row.password_hash))) throw new ActionError("ពាក្យសម្ងាត់មិនត្រឹមត្រូវ");
    const n = await withTx(async (c) => {
      const t = await q<{ n: number }>("SELECT count(*)::int AS n FROM transactions", [], c);
      await q("DELETE FROM transactions", [], c);
      await q("DELETE FROM transfers", [], c);
      await q("DELETE FROM counters", [], c);
      return t[0].n;
    });
    await audit(user, "reset_transactions", "transaction", null, `លុបប្រតិបត្តិការ ${n} ជួរ`);
    revalidatePath("/", "layout");
    return { deleted: n };
  });
}
