import { FilterBar } from "@/components/filter-bar";
import { Empty, Pagination } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { pageNum } from "@/lib/params";

export const dynamic = "force-dynamic";
export const metadata = { title: "កំណត់ត្រាសកម្មភាព" };
const SIZE = 50;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePage("audit.view");
  const sp = await searchParams;
  const page = pageNum(sp.page);
  const where: string[] = [];
  const params: any[] = [];
  if (sp.q) (params.push(`%${sp.q}%`), where.push(`(username ILIKE $${params.length} OR action ILIKE $${params.length} OR detail ILIKE $${params.length} OR entity_id ILIKE $${params.length})`));
  if (sp.from) (params.push(sp.from), where.push(`at >= ($${params.length}::date)::timestamp AT TIME ZONE 'Asia/Phnom_Penh'`));
  if (sp.to) (params.push(sp.to), where.push(`at < (($${params.length}::date + 1)::timestamp AT TIME ZONE 'Asia/Phnom_Penh')`));
  const w = where.length ? "WHERE " + where.join(" AND ") : "";
  const [rows, cnt] = await Promise.all([
    q<any>(`SELECT id, at, username, action, entity, entity_id, detail, ip FROM audit_logs ${w} ORDER BY at DESC, id DESC LIMIT ${SIZE} OFFSET ${(page - 1) * SIZE}`, params),
    one<{ n: number }>(`SELECT count(*)::int AS n FROM audit_logs ${w}`, params),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== "page" && v) as [string, string][]).toString();
  return (
    <>
      <FilterBar presets={false} fields={[{ name: "q", label: "ស្វែងរក", kind: "search" }, { name: "from", label: "ពីថ្ងៃ", kind: "date" }, { name: "to", label: "ដល់ថ្ងៃ", kind: "date" }]} />
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr>
                <th className="th">ពេលវេលា</th>
                <th className="th">អ្នកប្រើ</th>
                <th className="th">សកម្មភាព</th>
                <th className="th">វត្ថុ</th>
                <th className="th">ព័ត៌មានលម្អិត</th>
                <th className="th">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="td num whitespace-nowrap text-xs">{fmtDateTime(r.at)}</td>
                  <td className="td">{r.username}</td>
                  <td className="td num text-xs font-semibold">{r.action}</td>
                  <td className="td num text-xs">{[r.entity, r.entity_id].filter(Boolean).join(" #")}</td>
                  <td className="td max-w-[360px] truncate text-slate-600" title={r.detail || ""}>{r.detail}</td>
                  <td className="td num text-xs text-slate-400">{r.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty />}
        </div>
      </div>
      <div className="card -mt-px rounded-t-none">
        <Pagination page={page} total={cnt?.n ?? 0} size={SIZE} base={"/settings/audit" + (qs ? "?" + qs : "")} />
      </div>
    </>
  );
}
