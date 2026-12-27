import { can, requirePage } from "@/lib/auth";
import { one } from "@/lib/db";
import { DataView } from "./data-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "ទិន្នន័យ និង Backup" };

export default async function Page() {
  const user = await requirePage("data.import");
  const c = await one<any>("SELECT (SELECT count(*)::int FROM transactions) AS tx, (SELECT count(*)::int FROM projects) AS projects, (SELECT count(*)::int FROM transfers) AS transfers");
  return <DataView counts={c} canBackup={can(user, "data.backup")} canReset={can(user, "settings.manage")} />;
}
