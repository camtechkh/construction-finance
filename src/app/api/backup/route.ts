import { NextResponse } from "next/server";
import { audit, can, getCurrentUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { today } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword || !can(user, "data.backup")) return new NextResponse("Forbidden", { status: 403 });
  const tables = ["settings", "projects", "categories", "project_budgets", "accounts", "parties", "transactions", "transfers", "exchange_rates", "user_projects", "counters"];
  const data: Record<string, unknown> = { _meta: { app: "construction-finance", exportedAt: new Date().toISOString(), by: user.username, version: 1 } };
  for (const t of tables) data[t] = await q(`SELECT * FROM ${t} ORDER BY 1`);
  data.users = await q("SELECT id, username, name, email, phone, role, active, created_at FROM users ORDER BY id");
  await audit(user, "backup_export", "system", null);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="construction-finance-backup-${today()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
