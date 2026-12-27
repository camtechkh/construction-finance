"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { run, ActionError } from "@/lib/action";
import { audit, COOKIE, getCurrentUser, hashPassword, login, logout, sha256, verifyPassword } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { optText, reqText } from "@/lib/validate";

export async function loginAction(username: string, password: string) {
  return run(async () => {
    const r = await login(String(username || ""), String(password || ""));
    if (!r.ok) throw new ActionError(r.error);
    return { mustChange: r.mustChange };
  });
}

export async function logoutAction() {
  await logout();
  redirect("/login");
}

const pwSchema = z
  .object({
    current: z.string().min(1, "សូមបញ្ចូលពាក្យសម្ងាត់បច្ចុប្បន្ន"),
    next: z.string().min(6, "ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ").max(100),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { message: "ពាក្យសម្ងាត់បញ្ជាក់មិនដូចគ្នា" });

export async function changePasswordAction(input: z.input<typeof pwSchema>) {
  return run(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ActionError("សូមចូលប្រើប្រាស់ម្តងទៀត");
    const v = pwSchema.parse(input);
    const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=$1", [user.id]);
    if (!row || !(await verifyPassword(v.current, row.password_hash))) throw new ActionError("ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវ");
    if (v.next === v.current) throw new ActionError("ពាក្យសម្ងាត់ថ្មីត្រូវខុសពីពាក្យសម្ងាត់ចាស់");
    if (v.next === "admin123") throw new ActionError("ពាក្យសម្ងាត់នេះងាយស្មានពេក សូមជ្រើសរើសមួយផ្សេង");
    await q("UPDATE users SET password_hash=$2, must_change_password=FALSE WHERE id=$1", [user.id, await hashPassword(v.next)]);
    const token = (await cookies()).get(COOKIE)?.value;
    // ចេញពី session ផ្សេងៗទាំងអស់ (រក្សា session បច្ចុប្បន្ន)
    await q("DELETE FROM sessions WHERE user_id=$1 AND token_hash <> $2", [user.id, token ? sha256(token) : ""]);
    await audit(user, "password_change", "user", user.id);
  });
}

const profileSchema = z.object({ name: reqText("ឈ្មោះ", 100), email: optText(120), phone: optText(40) });

export async function updateProfileAction(input: z.input<typeof profileSchema>) {
  return run(async () => {
    const user = await getCurrentUser();
    if (!user) throw new ActionError("សូមចូលប្រើប្រាស់ម្តងទៀត");
    const v = profileSchema.parse(input);
    await q("UPDATE users SET name=$2, email=$3, phone=$4 WHERE id=$1", [user.id, v.name, v.email, v.phone]);
    await audit(user, "profile_update", "user", user.id);
  });
}
