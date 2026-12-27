import Link from "next/link";
import { ExportBar } from "@/components/export-bar";
import { FilterBar, type FilterDef } from "@/components/filter-bar";
import { PrintHeader } from "@/components/print-header";
import { Empty, PageHeader } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { fmtDate, fmtNum, fmtPct, fmtUSD, today } from "@/lib/format";
import { parseReportParams } from "@/lib/params";
import { getLookups } from "@/lib/queries";
import { buildReport, companyHeader, REPORT_LIST, type Col } from "@/lib/reports";

export const metadata = { title: "របាយការណ៍" };
export const dynamic = "force-dynamic";

function cell(c: Col, v: any) {
  if (v == null || v === "") return "";
  switch (c.type) {
    case "usd":
      return typeof v === "number" ? fmtUSD(v) : v;
    case "num":
      return typeof v === "number" ? fmtNum(v) : v;
    case "int":
      return typeof v === "number" ? fmtNum(v, 0) : v;
    case "pct":
      return typeof v === "number" ? fmtPct(v) : v;
    case "date":
      return fmtDate(v);
    default:
      return String(v);
  }
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePage("report.view");
  const sp = await searchParams;
  const list = REPORT_LIST.filter((r) => !r.perm || can(user, r.perm));
  const tab = list.find((r) => r.id === sp.tab) ?? list[0];
  const params = parseReportParams(sp);
  const [lookups, header] = await Promise.all([getLookups(user), companyHeader()]);

  let rep = null as Awaited<ReturnType<typeof buildReport>> | null;
  let err: string | null = null;
  {
    try {
      rep = await buildReport(tab.id, params, user);
    } catch (e: any) {
      err = e?.message || "មិនអាចបង្កើតរបាយការណ៍";
    }
  }

  const fields: FilterDef[] = [];
  if (tab.filters.includes("date")) fields.push({ name: "from", label: "ពីថ្ងៃ", kind: "date" }, { name: "to", label: "ដល់ថ្ងៃ", kind: "date" });
  if (tab.filters.includes("project")) fields.push({ name: "project", label: "គម្រោង", kind: "select", options: lookups.projects.map((p) => ({ value: p.id, label: p.name })) });
  if (tab.filters.includes("party")) fields.push({ name: "party", label: "ភាគី", kind: "select", allLabel: "— ជ្រើសរើស —", options: lookups.parties.map((p) => ({ value: p.id, label: p.name })) });
  if (tab.filters.includes("type")) fields.push({ name: "type", label: "ប្រភេទ", kind: "select", options: [{ value: "income", label: "ចំណូល" }, { value: "expense", label: "ចំណាយ" }] });

  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== "tab" && v) as [string, string][]);
  const exp = (fmt: string) => `/api/export?kind=${tab.id}&format=${fmt}${qs.toString() ? "&" + qs.toString() : ""}`;

  return (
    <>
      <PageHeader title="របាយការណ៍" desc={tab.desc}>
        {rep && <ExportBar title={tab.label} {...(can(user, "report.export") ? { excel: exp("xlsx"), csv: exp("csv") } : {})} />}
      </PageHeader>

      <div className="no-print mb-4 flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {list.map((r) => (
          <Link key={r.id} href={`/reports?tab=${r.id}`} className={`tab ${r.id === tab.id ? "tab-active" : ""}`}>
            {r.label}
          </Link>
        ))}
      </div>
      <FilterBar fields={fields} presets={tab.filters.includes("date")} />

      {err && (
        <div className="card">
          <Empty text={err} />
        </div>
      )}
      {rep && (
        <div id="print-area" className="card overflow-hidden">
          <PrintHeader title={rep.title} subtitle={rep.subtitle} />
          <div className="no-print border-b border-slate-100 px-5 py-4 text-center">
            <h2 className="mt-1 text-lg font-bold text-brand-950">{rep.title}</h2>
            <div className="text-sm text-slate-500">{rep.subtitle}</div>
          </div>
          <div className="overflow-x-auto">
            <table className="print-table w-full">
              <thead>
                <tr>
                  {rep.columns.map((c) => (
                    <th key={c.key} className={`th ${c.align === "right" || (c.type && c.type !== "text" && c.type !== "date") ? "text-right" : c.align === "center" ? "text-center" : ""}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rep.rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    {rep!.columns.map((c) => {
                      const v = r[c.key];
                      const right = c.align === "right" || (c.type && c.type !== "text" && c.type !== "date");
                      const neg = typeof v === "number" && v < 0 && (c.type === "usd" || c.type === "num");
                      return (
                        <td key={c.key} className={`td ${right ? "num text-right" : c.align === "center" ? "text-center" : ""} ${neg ? "text-rose-600" : ""}`}>
                          {cell(c, v)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              {rep.totals && (
                <tfoot>
                  <tr className="bg-amber-50 font-bold">
                    {rep.columns.map((c) => {
                      const right = c.align === "right" || (c.type && c.type !== "text" && c.type !== "date");
                      return (
                        <td key={c.key} className={`td ${right ? "num text-right" : ""}`}>
                          {cell(c, rep!.totals![c.key])}
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              )}
            </table>
            {!rep.rows.length && <Empty text="គ្មានទិន្នន័យក្នុងរយៈពេលនេះ" />}
          </div>
          {rep.notes && rep.notes.length > 0 && <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">{rep.notes.map((n, i) => <p key={i}>{n}</p>)}</div>}
          <div className="hidden px-5 py-3 text-xs text-slate-500 print:block">{header.footer}</div>
        </div>
      )}
    </>
  );
}
