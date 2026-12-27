"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ActionError, run } from "@/lib/action";
import { audit, guard, hashPassword, verifyPassword } from "@/lib/auth";
import { one, q, withTx } from "@/lib/db";
import { ROLE_KEYS } from "@/lib/permissions";
import { id as idz, optText, reqText } from "@/lib/validate";

const userSchema = z.object({
  id: idz.optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "ឈ្មោះអ្នកប្រើយ៉ាងតិច ៣ តួអក្សរ")
    .max(40)
    .regex(/^[a-z0-9._-]+$/, "ឈ្មោះអ្នកប្រើប្រើបានតែ a-z, 0-9, . _ -"),
  name: reqText("ឈ្មោះពេញ", 100),
  email: optText(120),
  phone: optText(40),
  role: z.enum(ROLE_KEYS as [string, ...string[]]),
  active: z.boolean(),
  password: z.string().max(100).optional().nullable(),
  projectIds: z.array(idz).default([]),
});

export async function saveUserAction(input: z.input<typeof userSchema>) {
  return run(async () => {
    const me = await guard("user.manage");
    const v = userSchema.parse(input);
    const pw = v.password?.trim() || "";
    if (!v.id && pw.length < 6) throw new ActionError("ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ");
    if (pw && pw.length < 6) throw new ActionError("ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៦ តួអក្សរ");

    const uid = await withTx(async (c) => {
      let userId = v.id;
      if (userId) {
        const old = await one<any>("SELECT * FROM users WHERE id=$1", [userId], c);
        if (!old) throw new ActionError("រកមិនឃើញអ្នកប្រើប្រាស់");
        if (userId === me.id && (v.role !== "admin" || !v.active)) throw new ActionError("អ្នកមិនអាចបន្ថយសិទ្ធិ ឬបិទគណនីរបស់ខ្លួនឯងបានទេ");
        if (old.role === "admin" && old.active && (v.role !== "admin" || !v.active)) {
          const n = await one<{ n: number }>("SELECT count(*)::int AS n FROM users WHERE role='admin' AND active AND id<>$1", [userId], c);
          if ((n?.n ?? 0) < 1) throw new ActionError("ត្រូវមាន Admin ដំណើរការយ៉ាងតិចម្នាក់");
        }
        await q(
          "UPDATE users SET username=$2,name=$3,email=$4,phone=$5,role=$6,active=$7, failed_attempts=0, locked_until=NULL WHERE id=$1",
          [userId, v.username, v.name, v.email, v.phone, v.role, v.active],
          c
        );
        if (pw) {
          await q("UPDATE users SET password_hash=$2, must_change_password=TRUE WHERE id=$1", [userId, await hashPassword(pw)], c);
        }
        if (old.role !== v.role || !v.active || pw) await q("DELETE FROM sessions WHERE user_id=$1", [userId], c);
      } else {
        const r = await q<{ id: number }>(
          "INSERT INTO users (username,name,email,phone,role,active,password_hash,must_change_password) VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE) RETURNING id",
          [v.username, v.name, v.email, v.phone, v.role, v.active, await hashPassword(pw)],
          c
        );
        userId = r[0].id;
      }
      await q("DELETE FROM user_projects WHERE user_id=$1", [userId], c);
      if (v.role === "manager" || v.role === "viewer") {
        for (const pid of new Set(v.projectIds)) await q("INSERT INTO user_projects (user_id, project_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [userId, pid], c);
      }
      return userId!;
    });
    await audit(me, v.id ? "user_update" : "user_create", "user", uid, `${v.username} (${v.role})${pw ? " + ប្តូរពាក្យសម្ងាត់" : ""}`);
    revalidatePath("/", "layout");
  });
}

export async function deleteUserAction(id: number) {
  return run(async () => {
    const me = await guard("user.manage");
    if (id === me.id) throw new ActionError("អ្នកមិនអាចលុបគណនីរបស់ខ្លួនឯងបានទេ");
    const u = await one<any>("SELECT username, role, active FROM users WHERE id=$1", [id]);
    if (!u) throw new ActionError("រកមិនឃើញអ្នកប្រើប្រាស់");
    if (u.role === "admin" && u.active) {
      const n = await one<{ n: number }>("SELECT count(*)::int AS n FROM users WHERE role='admin' AND active AND id<>$1", [id]);
      if ((n?.n ?? 0) < 1) throw new ActionError("ត្រូវមាន Admin ដំណើរការយ៉ាងតិចម្នាក់");
    }
    await q("DELETE FROM users WHERE id=$1", [id]);
    await audit(me, "user_delete", "user", id, u.username);
    revalidatePath("/", "layout");
  });
}

export async function signOutUserAction(id: number) {
  return run(async () => {
    const me = await guard("user.manage");
    await q("DELETE FROM sessions WHERE user_id=$1", [id]);
    await audit(me, "user_signout", "user", id);
  });
}

export async function checkPasswordAction(password: string) {
  return run(async () => {
    const me = await guard("settings.manage");
    const row = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=$1", [me.id]);
    if (!row || !(await verifyPassword(password, row.password_hash))) throw new ActionError("ពាក្យសម្ងាត់មិនត្រឹមត្រូវ");
  });
}
