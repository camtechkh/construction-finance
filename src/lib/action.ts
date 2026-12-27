import { ZodError } from "zod";

export class ActionError extends Error {}

export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e: any) {
    // ត្រូវបញ្ជូន redirect / notFound របស់ Next បន្តទៅ
    if (e && typeof e.digest === "string" && /^NEXT_(REDIRECT|NOT_FOUND)/.test(e.digest)) throw e;
    if (e instanceof ActionError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message || "ទិន្នន័យមិនត្រឹមត្រូវ" };
    if (e?.code === "23505") return { ok: false, error: "ទិន្នន័យនេះមានរួចហើយ (ឈ្មោះ ឬលេខកូដស្ទួន)" };
    if (e?.code === "23503") return { ok: false, error: "មិនអាចលុបបាន ព្រោះកំពុងត្រូវបានប្រើប្រាស់ដោយទិន្នន័យផ្សេង។ សូមបិទដំណើរការ (Inactive) ជំនួស" };
    if (e?.code === "23514") return { ok: false, error: "តម្លៃមួយចំនួនមិនត្រឹមត្រូវ" };
    console.error("action error:", e);
    return { ok: false, error: "មានបញ្ហាប្រព័ន្ធ សូមព្យាយាមម្តងទៀត" };
  }
}
