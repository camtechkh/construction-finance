import { FilterBar } from "@/components/filter-bar";
import { PageHeader, Pagination } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { fmtDate, fmtUSD, today } from "@/lib/format";
import { pageNum, parseTxFilter } from "@/lib/params";
import { getCurrentRate, getLookups, getTxNames, listTransactions, scopeOf } from "@/lib/queries";
import { TxView } from "./tx-view";
import { ExportBar } from "@/components/export-bar";
import { PrintHeader } from "@/components/print-header";

const SIZE = 25;

export async function TxPage({ searchParams, type }: { searchParams: Promise<Record<string, string | string[] | undefined>>; type?: "income" | "expense" }) {
  const user = await requirePage("tx.view");
  const sp = await searchParams;
  const f = parseTxFilter(sp);
  if (type) f.type = type;
  const page = pageNum(sp.page);
  const [list, lookups, rate, names] = await Promise.all([listTransactions(f, scopeOf(user), page, SIZE), getLookups(user), getCurrentRate(), getTxNames()]);
  const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (k === "page" || v == null ? [] : [[k, Array.isArray(v) ? v[0] : v]]))).toString();
  const path = type === "income" ? "/income" : type === "expense" ? "/expenses" : "/transactions";
  const base = path + (qs ? "?" + qs : "");
  const exportQs = (qs ? "&" + qs : "") + (type ? `&type=${type}` : "");
  const title = type === "income" ? "ចំណូល" : type === "expense" ? "ចំណាយ" : "ចំណូល និងចំណាយ";
  const catOpts = lookups.categories.filter((c) => !type || c.type === type).map((c) => ({ value: c.id, label: type ? c.name : `${c.type === "income" ? "ចំណូល" : "ចំណាយ"} · ${c.name}` }));
  const total = type === "income" ? list.income : type === "expense" ? list.expense : null;

  return (
    <>
      <PageHeader title={title} desc={type === "income" ? "កត់ត្រា និងតាមដានប្រាក់ចំណូលទាំងអស់" : type === "expense" ? "កត់ត្រា និងតាមដានការចំណាយទាំងអស់" : "ប្រតិបត្តិការទាំងអស់"}>
        {can(user, "report.export") ? <ExportBar title={title} excel={`/api/export?kind=transactions&format=xlsx${exportQs}`} csv={`/api/export?kind=transactions&format=csv${exportQs}`} /> : <ExportBar title={title} />}
      </PageHeader>
      <FilterBar
        fields={[
          { name: "q", label: "ស្វែងរក", kind: "search" },
          { name: "from", label: "ពីថ្ងៃ", kind: "date" },
          { name: "to", label: "ដល់ថ្ងៃ", kind: "date" },
          { name: "project", label: "គម្រោង", kind: "select", options: lookups.projects.map((p) => ({ value: p.id, label: p.name })) },
          ...(type ? [] : [{ name: "type", label: "ប្រភេទ", kind: "select" as const, options: [{ value: "income", label: "ចំណូល" }, { value: "expense", label: "ចំណាយ" }] }]),
          { name: "category", label: "ក្រុម", kind: "select", options: catOpts },
          { name: "currency", label: "រូបិយប័ណ្ណ", kind: "select", options: [{ value: "USD", label: "USD ($)" }, { value: "KHR", label: "KHR (៛)" }] },
          { name: "sender", label: "គណនីអ្នកផ្ញើ", kind: "select", options: names.senders.map((n) => ({ value: n, label: n })) },
          { name: "receiver", label: "គណនីអ្នកទទួល", kind: "select", options: names.receivers.map((n) => ({ value: n, label: n })) },
          { name: "party", label: "ភាគី", kind: "select", options: lookups.parties.map((p) => ({ value: p.id, label: p.name })) },
        ]}
      />
      {total != null ? (
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <div className={`card px-4 py-3 ${type === "income" ? "border-l-4 border-l-emerald-500" : "border-l-4 border-l-rose-500"}`}>
            <div className="text-xs font-semibold text-slate-500">{title}សរុប (តាមតម្រង)</div>
            <div className={`num text-xl font-bold ${type === "income" ? "text-emerald-700" : "text-rose-600"}`}>{fmtUSD(total)}</div>
          </div>
          <div className="card px-4 py-3">
            <div className="text-xs font-semibold text-slate-500">ចំនួនប្រតិបត្តិការ</div>
            <div className="num text-xl font-bold text-brand-700">{list.total}</div>
          </div>
        </div>
      ) : (
        <div className="mb-3 grid gap-3 sm:grid-cols-3">
          <div className="card px-4 py-3">
            <div className="text-xs font-semibold text-slate-500">ចំណូល (តាមតម្រង)</div>
            <div className="num text-lg font-bold text-emerald-700">{fmtUSD(list.income)}</div>
          </div>
          <div className="card px-4 py-3">
            <div className="text-xs font-semibold text-slate-500">ចំណាយ (តាមតម្រង)</div>
            <div className="num text-lg font-bold text-rose-600">{fmtUSD(list.expense)}</div>
          </div>
          <div className="card px-4 py-3">
            <div className="text-xs font-semibold text-slate-500">សមតុល្យ</div>
            <div className={`num text-lg font-bold ${list.income - list.expense < 0 ? "text-rose-600" : "text-brand-700"}`}>{fmtUSD(list.income - list.expense)}</div>
          </div>
        </div>
      )}
      <div id="print-area" className="bg-white">
        <PrintHeader title={title} subtitle={[f.from && `ពី ${fmtDate(f.from)}`, f.to && `ដល់ ${fmtDate(f.to)}`].filter(Boolean).join(" ") || "គ្រប់ពេលវេលា"} />
        <TxView
          rows={list.rows}
          lookups={lookups}
          rate={rate}
          userId={user.id}
          today={today()}
          type={type}
          names={names}
          allowNoProject={user.projectIds === null}
          perms={{ create: can(user, "tx.create"), edit: can(user, "tx.edit"), editAll: can(user, "tx.edit_all"), del: can(user, "tx.delete") }}
        />
      </div>
      <div className="no-print card -mt-px rounded-t-none">
        <Pagination page={page} total={list.total} size={SIZE} base={base} />
      </div>
    </>
  );
}
