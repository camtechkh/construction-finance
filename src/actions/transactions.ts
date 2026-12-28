"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ActionError, run } from "@/lib/action";
import { audit, canAccessProject, can, guard, type SessionUser } from "@/lib/auth";
import { nextDocNo, one, q, withTx } from "@/lib/db";
import { getCurrentRate, getSettings } from "@/lib/queries";
import { fmtDate, toUSD } from "@/lib/format";
import { dateStr, optId, optText } from "@/lib/validate";

const schema = z.object({
  id: z.number().int().positive().optional(),
  date: dateStr,
  type: z.enum(["income", "expense"], { errorMap: () => ({ message: "សូមជ្រើសរើសប្រភេទ" }) }),
  projectId: optId,
  categoryId: z.number({ required_error: "សូមជ្រើសរើសក្រុម", invalid_type_error: "សូមជ្រើសរើសក្រុម" }).int().positive("សូមជ្រើសរើសក្រុម"),
  currency: z.enum(["USD", "KHR"], { errorMap: () => ({ message: "សូមជ្រើសរើសរូបិយប័ណ្ណ" }) }),
  partyId: optId,
  amount: z.number({ required_error: "សូមបញ្ចូលចំនួនទឹកប្រាក់", invalid_type_error: "ចំនួនទឹកប្រាក់មិនត្រឹមត្រូវ" }).positive("ចំនួនទឹកប្រាក់ត្រូវធំជាង 0").max(1e12, "ចំនួនទឹកប្រាក់ធំពេក"),
  rate: z.number().positive("អត្រាប្តូរប្រាក់មិនត្រឹមត្រូវ").max(1e7).optional().nullable(),
  reference: optText(100),
  sender: optText(120),
  receiver: optText(120),
  description: optText(500),
});

async function assertNotLocked(user: SessionUser, date: string) {
  if (user.role === "admin") return;
  const s = await getSettings();
  if (s.lock_date && date <= s.lock_date) throw new ActionError(`ថ្ងៃទី ${fmtDate(date)} ត្រូវបានបិទបញ្ជី (រហូតដល់ ${fmtDate(s.lock_date)}) មិនអាចបន្ថែម កែ ឬលុបបានទេ`);
}

export async function saveTransactionAction(input: z.input<typeof schema>) {
  return run(async () => {
    const v = schema.parse(input);
    const user = await guard(v.id ? "tx.edit" : "tx.create");

    const [account, category, project, party] = await Promise.all([
      one<any>("SELECT id, currency, active FROM accounts WHERE currency=$1 ORDER BY active DESC, (type='cash') DESC, id LIMIT 1", [v.currency]),
      one<any>("SELECT id, type, active FROM categories WHERE id=$1", [v.categoryId]),
      v.projectId ? one<any>("SELECT id, status FROM projects WHERE id=$1", [v.projectId]) : Promise.resolve(null),
      v.partyId ? one<any>("SELECT id FROM parties WHERE id=$1", [v.partyId]) : Promise.resolve(null),
    ]);
    if (!account) throw new ActionError("មិនមានគណនីសម្រាប់រូបិយប័ណ្ណនេះទេ");
    if (!category) throw new ActionError("រកមិនឃើញក្រុម");
    if (category.type !== v.type) throw new ActionError("ក្រុមមិនត្រូវនឹងប្រភេទ (ចំណូល/ចំណាយ)");
    if (v.projectId && !project) throw new ActionError("រកមិនឃើញគម្រោង");
    if (v.partyId && !party) throw new ActionError("រកមិនឃើញអតិថិជន/អ្នកផ្គត់ផ្គង់");
    if (!v.projectId && user.projectIds !== null) throw new ActionError("សូមជ្រើសរើសគម្រោង");
    if (!canAccessProject(user, v.projectId ?? null) && user.projectIds !== null) throw new ActionError("អ្នកមិនមានសិទ្ធិលើគម្រោងនេះទេ");

    const currency = account.currency as "USD" | "KHR";
    const rate = currency === "KHR" ? v.rate || (await getCurrentRate()) : v.rate || (await getCurrentRate());
    const amountUsd = toUSD(v.amount, currency, rate);
    if (amountUsd <= 0) throw new ActionError("ចំនួនទឹកប្រាក់តូចពេក");
    await assertNotLocked(user, v.date);

    if (v.id) {
      const old = await one<any>("SELECT * FROM transactions WHERE id=$1", [v.id]);
      if (!old) throw new ActionError("រកមិនឃើញប្រតិបត្តិការនេះ");
      if (!canAccessProject(user, old.project_id) && user.projectIds !== null) throw new ActionError("អ្នកមិនមានសិទ្ធិលើគម្រោងនេះទេ");
      if (old.created_by !== user.id && !can(user, "tx.edit_all")) throw new ActionError("អ្នកអាចកែបានតែប្រតិបត្តិការដែលអ្នកបានបង្កើតខ្លួនឯង");
      await assertNotLocked(user, old.tx_date);
      await withTx(async (c) => {
        const docNo = old.type !== v.type ? await nextDocNo(c, v.type === "income" ? "IN" : "EX") : old.doc_no;
        await q(
          `UPDATE transactions SET doc_no=$2, tx_date=$3, type=$4, project_id=$5, category_id=$6, account_id=$7, party_id=$8,
                  currency=$9, amount=$10, rate=$11, amount_usd=$12, reference=$13, description=$14, updated_by=$15, sender=$16, receiver=$17, updated_at=now()
            WHERE id=$1`,
          [v.id, docNo, v.date, v.type, v.projectId, v.categoryId, account.id, v.partyId, currency, v.amount, rate, amountUsd, v.reference, v.description, user.id, v.sender, v.receiver],
          c
        );
      });
      await audit(user, "tx_update", "transaction", v.id, `${old.doc_no}: ${old.amount} ${old.currency} → ${v.amount} ${currency}`);
    } else {
      const id = await withTx(async (c) => {
        const docNo = await nextDocNo(c, v.type === "income" ? "IN" : "EX");
        const r = await q<{ id: number }>(
          `INSERT INTO transactions (doc_no, tx_date, type, project_id, category_id, account_id, party_id, currency, amount, rate, amount_usd, reference, description, created_by, updated_by, sender, receiver)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$15,$16) RETURNING id`,
          [docNo, v.date, v.type, v.projectId, v.categoryId, account.id, v.partyId, currency, v.amount, rate, amountUsd, v.reference, v.description, user.id, v.sender, v.receiver],
          c
        );
        return r[0].id;
      });
      await audit(user, "tx_create", "transaction", id, `${v.type} ${v.amount} ${currency}`);
    }
    revalidatePath("/", "layout");
  });
}

export async function deleteTransactionAction(id: number) {
  return run(async () => {
    const user = await guard("tx.delete");
    const old = await one<any>("SELECT * FROM transactions WHERE id=$1", [id]);
    if (!old) throw new ActionError("រកមិនឃើញប្រតិបត្តិការនេះ");
    if (!canAccessProject(user, old.project_id) && user.projectIds !== null) throw new ActionError("អ្នកមិនមានសិទ្ធិលើគម្រោងនេះទេ");
    await assertNotLocked(user, old.tx_date);
    await q("DELETE FROM transactions WHERE id=$1", [id]);
    await audit(user, "tx_delete", "transaction", id, `${old.doc_no} ${old.type} ${old.amount} ${old.currency} (${fmtDate(old.tx_date)})`);
    revalidatePath("/", "layout");
  });
}
