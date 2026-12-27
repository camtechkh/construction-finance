import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { q, one } from "./db";
import { ROLES, roleCan, type Permission, type Role } from "./permissions";
import { ActionError } from "./action";

export const COOKIE = "cf_session";
const SESSION_DAYS = 7;
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10);

export type SessionUser = {
  id: number;
  username: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
  /** null = ឃើញគ្រប់គម្រោង */
  projectIds: number[] | null;
};

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const th = sha256(token);
  const row = await one<any>(
    `SELECT u.id, u.username, u.name, u.role, u.must_change_password, s.last_seen_at,
            ARRAY(SELECT project_id FROM user_projects WHERE user_id = u.id) AS project_ids
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active`,
    [th]
  );
  if (!row) return null;
  const role = row.role as Role;
  let projectIds: number[] | null = null;
  if (!ROLES[role].allProjects) {
    projectIds = (row.project_ids as number[]) ?? [];
  }
  if (Date.now() - new Date(row.last_seen_at).getTime() > 10 * 60 * 1000) {
    await q("UPDATE sessions SET last_seen_at = now(), expires_at = now() + ($2 || ' days')::interval WHERE token_hash=$1", [th, String(SESSION_DAYS)]);
  }
  return { id: row.id, username: row.username, name: row.name, role, mustChangePassword: row.must_change_password, projectIds };
});

export function can(user: SessionUser | null | undefined, perm: Permission): boolean {
  return !!user && roleCan(user.role, perm);
}

export function canAccessProject(user: SessionUser, projectId: number | null | undefined): boolean {
  if (user.projectIds === null) return true;
  if (projectId == null) return false;
  return user.projectIds.includes(projectId);
}

/** សម្រាប់ Server Actions */
export async function guard(perm?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ActionError("សូមចូលប្រើប្រាស់ម្តងទៀត (Session ផុតកំណត់)");
  if (user.mustChangePassword) throw new ActionError("សូមប្តូរពាក្យសម្ងាត់ជាមុនសិន");
  if (perm && !can(user, perm)) throw new ActionError("អ្នកមិនមានសិទ្ធិធ្វើសកម្មភាពនេះទេ");
  return user;
}

/** សម្រាប់ទំព័រ (Server Components) */
export async function requirePage(perm?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/profile?force=1");
  if (perm && !can(user, perm)) redirect("/forbidden");
  return user;
}

export async function clientInfo() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";
  return { ip, ua: (h.get("user-agent") || "").slice(0, 200) };
}

export async function audit(
  user: { id: number; username: string } | null,
  action: string,
  entity?: string,
  entityId?: string | number | null,
  detail?: string
) {
  let ip = "";
  try {
    ip = (await clientInfo()).ip;
  } catch {}
  await q("INSERT INTO audit_logs (user_id, username, action, entity, entity_id, detail, ip) VALUES ($1,$2,$3,$4,$5,$6,$7)", [
    user?.id ?? null,
    user?.username ?? null,
    action,
    entity ?? null,
    entityId != null ? String(entityId) : null,
    detail ? detail.slice(0, 1000) : null,
    ip || null,
  ]);
}

export async function login(usernameRaw: string, password: string): Promise<{ ok: true; mustChange: boolean } | { ok: false; error: string }> {
  const username = usernameRaw.trim().toLowerCase();
  if (!username || !password) return { ok: false, error: "សូមបញ្ចូលឈ្មោះអ្នកប្រើ និងពាក្យសម្ងាត់" };
  const u = await one<any>("SELECT * FROM users WHERE username=$1", [username]);
  if (!u) {
    await bcrypt.compare(password, DUMMY_HASH);
    await audit(null, "login_failed", "user", null, `ឈ្មោះមិនមាន: ${username}`);
    return { ok: false, error: "ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ" };
  }
  if (u.locked_until && new Date(u.locked_until).getTime() > Date.now()) {
    const mins = Math.ceil((new Date(u.locked_until).getTime() - Date.now()) / 60000);
    return { ok: false, error: `គណនីត្រូវបានចាក់សោបណ្តោះអាសន្ន សូមព្យាយាមម្តងទៀតក្នុងរយៈ ${mins} នាទី` };
  }
  const okPw = await bcrypt.compare(password, u.password_hash);
  if (!okPw) {
    const fails = u.failed_attempts + 1;
    if (fails >= MAX_FAILS) {
      await q("UPDATE users SET failed_attempts=0, locked_until = now() + ($2 || ' minutes')::interval WHERE id=$1", [u.id, String(LOCK_MINUTES)]);
      await audit(u, "login_locked", "user", u.id, `ខុសពាក្យសម្ងាត់ ${MAX_FAILS} ដង`);
      return { ok: false, error: `ខុសពាក្យសម្ងាត់ច្រើនដងពេក។ គណនីត្រូវបានចាក់សោ ${LOCK_MINUTES} នាទី` };
    }
    await q("UPDATE users SET failed_attempts=$2 WHERE id=$1", [u.id, fails]);
    await audit(u, "login_failed", "user", u.id, "ពាក្យសម្ងាត់ខុស");
    return { ok: false, error: `ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ (នៅសល់ ${MAX_FAILS - fails} ដង)` };
  }
  if (!u.active) return { ok: false, error: "គណនីនេះត្រូវបានបិទដំណើរការ សូមទាក់ទងអ្នកគ្រប់គ្រង" };

  const token = crypto.randomBytes(32).toString("hex");
  const { ip, ua } = await clientInfo();
  await q("INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent) VALUES ($1,$2, now() + ($3 || ' days')::interval, $4, $5)", [
    sha256(token),
    u.id,
    String(SESSION_DAYS),
    ip || null,
    ua || null,
  ]);
  await q("UPDATE users SET failed_attempts=0, locked_until=NULL, last_login_at=now() WHERE id=$1", [u.id]);
  await q("DELETE FROM sessions WHERE expires_at < now()");
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  await audit(u, "login", "user", u.id);
  return { ok: true, mustChange: u.must_change_password };
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const user = await getCurrentUser();
    await q("DELETE FROM sessions WHERE token_hash=$1", [sha256(token)]);
    if (user) await audit(user, "logout", "user", user.id);
  }
  jar.delete(COOKIE);
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}
