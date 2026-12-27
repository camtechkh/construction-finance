"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ActionError, run } from "@/lib/action";
import { audit, guard } from "@/lib/auth";
import { nextDocNo, one, q, withTx } from "@/lib/db";
import { getSettings } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { dateStr, optText } from "@/lib/validate";

const schema = z.object({
  date: dateStr,
  fromAccountId: z.number({ invalid_type_error: "សូមជ្រើសរើសគណនីប្រភព", required_error: "សូមជ្រើសរើសគណនីប្រភព" }).int().positive("សូមជ្រើសរើសគណនីប្រភព"),
  toAccountId: z.number({ invalid_type_error: "សូមជ្រើសរើសគណនីទទួល", required_error: "សូមជ្រើសរើសគណនីទទួល" }).int().positive("សូមជ្រើសរើសគណនីទទួល"),
  fromAmount: z.number({ invalid_type_error: "ចំនួនទឹកប្រាក់មិនត្រឹមត្រូវ" }).positive("ចំនួនទឹកប្រាក់ត្រូវធំជាង 0").max(1e12),
  toAmount: z.number().positive("ចំនួនទឹកប្រាក់ទទួលមិនត្រឹមត្រូវ").max(1e12).optional().nullable(),
  note: optText(300),
});

export async function createTransferAction(input: z.input<typeof schema>) {
  return run(async () => {
    const user = await guard("transfer.manage");
    const v = schema.parse(input);
    if (v.fromAccountId === v.toAccountId) throw new ActionError("គណនីប្រភព និងគណនីទទួលត្រូវខុសគ្នា");
    const [from, to] = await Promise.all([
      one<any>("SELECT id, currency, name FROM accounts WHERE id=$1", [v.fromAccountId]),
      one<any>("SELECT id, currency, name FROM accounts WHERE id=$1", [v.toAccountId]),
    ]);
    if (!from || !to) throw new ActionError("រកមិនឃើញគណនី");
    let toAmount = v.fromAmount;
    if (from.currency !== to.currency) {
      if (!v.toAmount) throw new ActionError(`គណនីមានរូបិយប័ណ្ណខុសគ្នា សូមបញ្ចូលចំនួនទឹកប្រាក់ដែលទទួលបាន (${to.currency})`);
      toAmount = v.toAmount;
    }
    if (user.role !== "admin") {
      const s = await getSettings();
      if (s.lock_date && v.date <= s.lock_date) throw new ActionError(`ថ្ងៃទី ${fmtDate(v.date)} ត្រូវបានបិទបញ្ជីរួចហើយ`);
    }
    const id = await withTx(async (c) => {
      const docNo = await nextDocNo(c, "TR");
      const r = await q<{ id: number }>(
        "INSERT INTO transfers (doc_no, tx_date, from_account_id, to_account_id, from_amount, to_amount, note, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
        [docNo, v.date, v.fromAccountId, v.toAccountId, v.fromAmount, toAmount, v.note, user.id],
        c
      );
      return r[0].id;
    });
    await audit(user, "transfer_create", "transfer", id, `${from.name} → ${to.name}: ${v.fromAmount} ${from.currency}`);
    revalidatePath("/", "layout");
  });
}

export async function deleteTransferAction(id: number) {
  return run(async () => {
    const user = await guard("transfer.manage");
    const old = await one<any>("SELECT * FROM transfers WHERE id=$1", [id]);
    if (!old) throw new ActionError("រកមិនឃើញការផ្ទេរនេះ");
    if (user.role !== "admin") {
      const s = await getSettings();
      if (s.lock_date && old.tx_date <= s.lock_date) throw new ActionError("ការផ្ទេរនេះស្ថិតក្នុងគ្រាដែលបានបិទបញ្ជី");
    }
    await q("DELETE FROM transfers WHERE id=$1", [id]);
    await audit(user, "transfer_delete", "transfer", id, old.doc_no);
    revalidatePath("/", "layout");
  });
}
