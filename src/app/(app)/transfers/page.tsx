import { PageHeader, Pagination } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { can, requirePage } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { getLookups } from "@/lib/queries";
import { pageNum } from "@/lib/params";
import { today } from "@/lib/format";
import { TransfersView } from "./transfers-view";

export const metadata = { title: "ផ្ទេរលុយ" };
export const dynamic = "force-dynamic";
const SIZE = 25;

export default async function TransfersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePage("transfer.view");
  const sp = await searchParams;
  const page = pageNum(sp.page);
  const where: string[] = [];
  const params: any[] = [];
  if (sp.from) (params.push(sp.from), where.push(`t.tx_date >= $${params.length}`));
  if (sp.to) (params.push(sp.to), where.push(`t.tx_date <= $${params.length}`));
  if (sp.account && /^\d+$/.test(sp.account)) (params.push(Number(sp.account)), where.push(`(t.from_account_id=$${params.length} OR t.to_account_id=$${params.length})`));
  const w = where.length ? "WHERE " + where.join(" AND ") : "";
  const [rows, cnt, lookups] = await Promise.all([
    q<any>(
      `SELECT t.id, t.doc_no, t.tx_date, t.from_amount, t.to_amount, t.note, fa.name AS from_name, fa.currency AS from_cur, ta.name AS to_name, ta.currency AS to_cur
       FROM transfers t JOIN accounts fa ON fa.id=t.from_account_id JOIN accounts ta ON ta.id=t.to_account_id
       ${w} ORDER BY t.tx_date DESC, t.id DESC LIMIT ${SIZE} OFFSET ${(page - 1) * SIZE}`,
      params
    ),
    one<{ n: number }>(`SELECT count(*)::int AS n FROM transfers t ${w}`, params),
    getLookups(user),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== "page" && v) as [string, string][]).toString();
  return (
    <>
      <PageHeader title="ផ្ទេរលុយរវាងគណនី" desc="ផ្ទេរសាច់ប្រាក់ ដាក់/ដកធនាគារ ឬប្តូររូបិយប័ណ្ណ (មិនប៉ះពាល់ចំណូលចំណាយ)" />
      <FilterBar fields={[{ name: "from", label: "ពីថ្ងៃ", kind: "date" }, { name: "to", label: "ដល់ថ្ងៃ", kind: "date" }, { name: "account", label: "គណនី", kind: "select", options: lookups.accounts.map((a) => ({ value: a.id, label: a.name })) }]} />
      <TransfersView rows={rows} accounts={lookups.accounts} canManage={can(user, "transfer.manage")} today={today()} />
      <div className="card -mt-px rounded-t-none">
        <Pagination page={page} total={cnt?.n ?? 0} size={SIZE} base={"/transfers" + (qs ? "?" + qs : "")} />
      </div>
    </>
  );
}
