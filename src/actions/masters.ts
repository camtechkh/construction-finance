"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ActionError, run } from "@/lib/action";
import { audit, guard } from "@/lib/auth";
import { one, q, withTx } from "@/lib/db";
import { dateStr, id as idz, money, optDate, optText, reqText } from "@/lib/validate";
import { clearSettingsCache } from "@/lib/queries";

const refresh = () => revalidatePath("/", "layout");

/* ------------------------------- projects ------------------------------- */
const projectSchema = z.object({
  id: idz.optional(),
  code: optText(30),
  name: reqText("ឈ្មោះគម្រោង", 150),
  client_name: optText(150),
  location: optText(200),
  start_date: optDate,
  end_date: optDate,
  status: z.enum(["planning", "active", "on_hold", "completed", "cancelled"]),
  budget: money("ថវិកា"),
  contract_value: money("តម្លៃកិច្ចសន្យា"),
  notes: optText(1000),
  budgets: z.array(z.object({ categoryId: idz, amount: money("ថវិកាក្រុម") })).default([]),
});

export async function saveProjectAction(input: z.input<typeof projectSchema>) {
  return run(async () => {
    const user = await guard("project.manage");
    const v = projectSchema.parse(input);
    if (v.start_date && v.end_date && v.end_date < v.start_date) throw new ActionError("ថ្ងៃបញ្ចប់ត្រូវនៅក្រោយថ្ងៃចាប់ផ្តើម");
    const sum = v.budgets.reduce((a, b) => a + b.amount, 0);
    const budget = v.budget > 0 ? v.budget : sum;
    const pid = await withTx(async (c) => {
      let projectId = v.id;
      if (projectId) {
        const r = await q(
          `UPDATE projects SET code=$2,name=$3,client_name=$4,location=$5,start_date=$6,end_date=$7,status=$8,budget=$9,contract_value=$10,notes=$11,updated_at=now() WHERE id=$1 RETURNING id`,
          [projectId, v.code, v.name, v.client_name, v.location, v.start_date, v.end_date, v.status, budget, v.contract_value, v.notes],
          c
        );
        if (!r.length) throw new ActionError("រកមិនឃើញគម្រោង");
      } else {
        const r = await q<{ id: number }>(
          `INSERT INTO projects (code,name,client_name,location,start_date,end_date,status,budget,contract_value,notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
          [v.code, v.name, v.client_name, v.location, v.start_date, v.end_date, v.status, budget, v.contract_value, v.notes],
          c
        );
        projectId = r[0].id;
      }
      await q("DELETE FROM project_budgets WHERE project_id=$1", [projectId], c);
      for (const b of v.budgets) {
        if (b.amount > 0) await q("INSERT INTO project_budgets (project_id, category_id, amount) VALUES ($1,$2,$3)", [projectId, b.categoryId, b.amount], c);
      }
      return projectId!;
    });
    await audit(user, v.id ? "project_update" : "project_create", "project", pid, v.name);
    refresh();
    return { id: pid };
  });
}

export async function deleteProjectAction(id: number) {
  return run(async () => {
    const user = await guard("project.manage");
    const p = await one<any>("SELECT name, (SELECT count(*)::int FROM transactions WHERE project_id=$1) AS n FROM projects WHERE id=$1", [id]);
    if (!p) throw new ActionError("រកមិនឃើញគម្រោង");
    if (p.n > 0) throw new ActionError(`មិនអាចលុបបានទេ ព្រោះគម្រោងនេះមាន ${p.n} ប្រតិបត្តិការ។ សូមប្តូរស្ថានភាពទៅ «បានបញ្ចប់» ឬ «បោះបង់» ជំនួស`);
    await q("DELETE FROM projects WHERE id=$1", [id]);
    await audit(user, "project_delete", "project", id, p.name);
    refresh();
  });
}

/* ------------------------------- categories ------------------------------- */
const categorySchema = z.object({
  id: idz.optional(),
  type: z.enum(["income", "expense"]),
  name: reqText("ឈ្មោះក្រុម", 80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "ពណ៌មិនត្រឹមត្រូវ").default("#64748b"),
  active: z.boolean().default(true),
});

export async function saveCategoryAction(input: z.input<typeof categorySchema>) {
  return run(async () => {
    const user = await guard("category.manage");
    const v = categorySchema.parse(input);
    if (v.id) {
      const old = await one<any>("SELECT type, (SELECT count(*)::int FROM transactions WHERE category_id=$1) AS n FROM categories WHERE id=$1", [v.id]);
      if (!old) throw new ActionError("រកមិនឃើញក្រុម");
      if (old.type !== v.type && old.n > 0) throw new ActionError("មិនអាចប្តូរប្រភេទ (ចំណូល/ចំណាយ) បានទេ ព្រោះក្រុមនេះមានប្រតិបត្តិការរួចហើយ");
      await q("UPDATE categories SET type=$2,name=$3,color=$4,active=$5 WHERE id=$1", [v.id, v.type, v.name, v.color, v.active]);
    } else {
      await q("INSERT INTO categories (type,name,color,active,sort) VALUES ($1,$2,$3,$4,(SELECT COALESCE(MAX(sort),0)+1 FROM categories))", [v.type, v.name, v.color, v.active]);
    }
    await audit(user, v.id ? "category_update" : "category_create", "category", v.id ?? null, v.name);
    refresh();
  });
}

export async function deleteCategoryAction(id: number) {
  return run(async () => {
    const user = await guard("category.manage");
    const c = await one<any>("SELECT name FROM categories WHERE id=$1", [id]);
    if (!c) throw new ActionError("រកមិនឃើញក្រុម");
    await q("DELETE FROM categories WHERE id=$1", [id]);
    await audit(user, "category_delete", "category", id, c.name);
    refresh();
  });
}

/* ------------------------------- accounts ------------------------------- */
const accountSchema = z.object({
  id: idz.optional(),
  name: reqText("ឈ្មោះគណនី", 80),
  type: z.enum(["cash", "bank", "wallet"]),
  currency: z.enum(["USD", "KHR"]),
  opening_balance: z.number({ invalid_type_error: "សមតុល្យដើមមិនត្រឹមត្រូវ" }).finite().min(-1e12).max(1e12),
  active: z.boolean().default(true),
  note: optText(300),
});

export async function saveAccountAction(input: z.input<typeof accountSchema>) {
  return run(async () => {
    const user = await guard("account.manage");
    const v = accountSchema.parse(input);
    if (v.id) {
      const old = await one<any>(
        "SELECT currency, (SELECT count(*)::int FROM transactions WHERE account_id=$1) + (SELECT count(*)::int FROM transfers WHERE from_account_id=$1 OR to_account_id=$1) AS n FROM accounts WHERE id=$1",
        [v.id]
      );
      if (!old) throw new ActionError("រកមិនឃើញគណនី");
      if (old.currency !== v.currency && old.n > 0) throw new ActionError("មិនអាចប្តូររូបិយប័ណ្ណបានទេ ព្រោះគណនីនេះមានប្រតិបត្តិការរួចហើយ");
      await q("UPDATE accounts SET name=$2,type=$3,currency=$4,opening_balance=$5,active=$6,note=$7 WHERE id=$1", [v.id, v.name, v.type, v.currency, v.opening_balance, v.active, v.note]);
    } else {
      await q("INSERT INTO accounts (name,type,currency,opening_balance,active,note) VALUES ($1,$2,$3,$4,$5,$6)", [v.name, v.type, v.currency, v.opening_balance, v.active, v.note]);
    }
    await audit(user, v.id ? "account_update" : "account_create", "account", v.id ?? null, v.name);
    refresh();
  });
}

export async function deleteAccountAction(id: number) {
  return run(async () => {
    const user = await guard("account.manage");
    const a = await one<any>("SELECT name FROM accounts WHERE id=$1", [id]);
    if (!a) throw new ActionError("រកមិនឃើញគណនី");
    await q("DELETE FROM accounts WHERE id=$1", [id]);
    await audit(user, "account_delete", "account", id, a.name);
    refresh();
  });
}

/* ------------------------------- parties ------------------------------- */
const partySchema = z.object({
  id: idz.optional(),
  name: reqText("ឈ្មោះ", 120),
  type: z.enum(["client", "supplier", "worker", "other"]),
  phone: optText(40),
  address: optText(200),
  note: optText(300),
  active: z.boolean().default(true),
});

export async function savePartyAction(input: z.input<typeof partySchema>) {
  return run(async () => {
    const user = await guard("party.manage");
    const v = partySchema.parse(input);
    if (v.id) {
      await q("UPDATE parties SET name=$2,type=$3,phone=$4,address=$5,note=$6,active=$7 WHERE id=$1", [v.id, v.name, v.type, v.phone, v.address, v.note, v.active]);
    } else {
      await q("INSERT INTO parties (name,type,phone,address,note,active) VALUES ($1,$2,$3,$4,$5,$6)", [v.name, v.type, v.phone, v.address, v.note, v.active]);
    }
    await audit(user, v.id ? "party_update" : "party_create", "party", v.id ?? null, v.name);
    refresh();
  });
}

export async function deletePartyAction(id: number) {
  return run(async () => {
    const user = await guard("party.manage");
    const p = await one<any>("SELECT name FROM parties WHERE id=$1", [id]);
    if (!p) throw new ActionError("រកមិនឃើញទិន្នន័យ");
    await q("DELETE FROM parties WHERE id=$1", [id]);
    await audit(user, "party_delete", "party", id, p.name);
    refresh();
  });
}

/* ------------------------------- exchange rates ------------------------------- */
const rateSchema = z.object({
  date: dateStr,
  rate: z.number({ invalid_type_error: "អត្រាមិនត្រឹមត្រូវ", required_error: "សូមបញ្ចូលអត្រា" }).positive("អត្រាត្រូវធំជាង 0").max(1e6),
});

export async function saveRateAction(input: z.input<typeof rateSchema>) {
  return run(async () => {
    const user = await guard("rate.manage");
    const v = rateSchema.parse(input);
    await q(
      "INSERT INTO exchange_rates (rate_date, khr_per_usd, created_by) VALUES ($1,$2,$3) ON CONFLICT (rate_date) DO UPDATE SET khr_per_usd=EXCLUDED.khr_per_usd, created_by=EXCLUDED.created_by, created_at=now()",
      [v.date, v.rate, user.id]
    );
    await audit(user, "rate_save", "exchange_rate", v.date, `1$ = ${v.rate}៛`);
    clearSettingsCache();
    refresh();
  });
}

export async function deleteRateAction(id: number) {
  return run(async () => {
    const user = await guard("rate.manage");
    const n = await one<{ n: number }>("SELECT count(*)::int AS n FROM exchange_rates");
    if ((n?.n ?? 0) <= 1) throw new ActionError("ត្រូវមានអត្រាយ៉ាងតិចមួយ");
    await q("DELETE FROM exchange_rates WHERE id=$1", [id]);
    await audit(user, "rate_delete", "exchange_rate", id);
    refresh();
  });
}

/* ------------------------------- settings ------------------------------- */
const settingsSchema = z.object({
  company_name: reqText("ឈ្មោះក្រុមហ៊ុន", 150),
  company_address: optText(300),
  company_phone: optText(60),
  company_email: optText(120),
  report_footer: optText(300),
  lock_date: optDate,
});

export async function saveSettingsAction(input: z.input<typeof settingsSchema>) {
  return run(async () => {
    const user = await guard("settings.manage");
    const v = settingsSchema.parse(input);
    for (const [k, val] of Object.entries(v)) {
      await q("INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()", [k, (val as string | null) ?? ""]);
    }
    await audit(user, "settings_update", "settings", null, v.lock_date ? `បិទបញ្ជីដល់ ${v.lock_date}` : undefined);
    clearSettingsCache();
    refresh();
  });
}

/* ------------------------------- logo ------------------------------- */
async function setKey(key: string, value: string) {
  await q("INSERT INTO settings (key,value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()", [key, value]);
}

/** អាប់ឡូត Logo (data URL ដែលបានបង្រួមពី browser) */
export async function uploadLogoAction(dataUrl: string) {
  return run(async () => {
    const user = await guard("settings.manage");
    if (typeof dataUrl !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) throw new ActionError("ឯកសារ Logo មិនត្រឹមត្រូវ (ប្រើ PNG/JPG/WEBP)");
    if (dataUrl.length > 600_000) throw new ActionError("រូប Logo ធំពេក សូមប្រើរូបតូចជាងនេះ");
    await setKey("company_logo_data", dataUrl);
    await setKey("logo_v", String(Date.now()));
    await audit(user, "logo_upload", "settings", null);
    clearSettingsCache();
    refresh();
  });
}

export async function removeLogoAction() {
  return run(async () => {
    const user = await guard("settings.manage");
    await setKey("company_logo_data", "");
    await setKey("logo_v", "");
    await audit(user, "logo_remove", "settings", null);
    clearSettingsCache();
    refresh();
  });
}

/** បិទបញ្ជីដល់ថ្ងៃដែលបានជ្រើស (ឬបើកវិញ ដោយផ្ញើ "") */
export async function closeBooksAction(date: string) {
  return run(async () => {
    const user = await guard("settings.manage");
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ActionError("ថ្ងៃមិនត្រឹមត្រូវ");
    await setKey("lock_date", date);
    await audit(user, date ? "books_close" : "books_reopen", "settings", null, date ? `បិទបញ្ជីដល់ ${date}` : "បើកបញ្ជីវិញ");
    clearSettingsCache();
    refresh();
  });
}

/** កំណត់សមតុល្យដើម តាមរូបិយប័ណ្ណ */
export async function saveOpeningBalanceAction(currency: "USD" | "KHR", amount: number) {
  return run(async () => {
    const user = await guard("account.manage");
    if (currency !== "USD" && currency !== "KHR") throw new ActionError("រូបិយប័ណ្ណមិនត្រឹមត្រូវ");
    if (!Number.isFinite(amount) || Math.abs(amount) > 1e12) throw new ActionError("ចំនួនទឹកប្រាក់មិនត្រឹមត្រូវ");
    const acc = await one<{ id: number }>("SELECT id FROM accounts WHERE currency=$1 ORDER BY active DESC, (type='cash') DESC, id LIMIT 1", [currency]);
    if (!acc) throw new ActionError("មិនមានគណនីសម្រាប់រូបិយប័ណ្ណនេះទេ");
    await q("UPDATE accounts SET opening_balance=$2 WHERE id=$1", [acc.id, amount]);
    await q("UPDATE accounts SET opening_balance=0 WHERE currency=$1 AND id<>$2", [currency, acc.id]);
    await audit(user, "opening_balance", "account", acc.id, `${currency} ${amount}`);
    refresh();
  });
}
