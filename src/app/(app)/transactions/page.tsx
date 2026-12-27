import { FilterBar } from "@/components/filter-bar";
import { PageHeader, Pagination } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { fmtUSD, today } from "@/lib/format";
import { pageNum, parseTxFilter } from "@/lib/params";
import { getCurrentRate, getLookups, listTransactions, scopeOf } from "@/lib/queries";
import { TxView } from "./tx-view";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "ចំណូល ចំណាយ" };
export const dynamic = "force-dynamic";
const SIZE = 25;

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePage("tx.view");
  const sp = await searchParams;
  const f = parseTxFilter(sp);
  const page = pageNum(sp.page);
  const [list, lookups, rate] = await Promise.all([listTransactions(f, scopeOf(user), page, SIZE), getLookups(user), getCurrentRate()]);
  const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (k === "page" || v == null ? [] : [[k, Array.isArray(v) ? v[0] : v]]))).toString();
  const base = "/transactions" + (qs ? "?" + qs : "");
  const exportQs = qs ? "&" + qs : "";

  return (
    <>
      <PageHeader title="ចំណូល និងចំណាយ" desc="កត់ត្រា និងតាមដានរាល់ប្រតិបត្តិការចំណូលចំណាយ">
        <PrintButton />
        {can(user, "report.export") && (
          <>
            <a className="btn-ghost" href={`/api/export?kind=transactions&format=xlsx${exportQs}`}>
              ⬇ Excel
            </a>
            <a className="btn-ghost" href={`/api/export?kind=transactions&format=csv${exportQs}`}>
              ⬇ CSV
            </a>
          </>
        )}
      </PageHeader>
      <FilterBar
        fields={[
          { name: "q", label: "ស្វែងរក", kind: "search" },
          { name: "from", label: "ពីថ្ងៃ", kind: "date" },
          { name: "to", label: "ដល់ថ្ងៃ", kind: "date" },
          { name: "project", label: "គម្រោង", kind: "select", options: lookups.projects.map((p) => ({ value: p.id, label: p.name })) },
          { name: "type", label: "ប្រភេទ", kind: "select", options: [{ value: "income", label: "ចំណូល" }, { value: "expense", label: "ចំណាយ" }] },
          { name: "category", label: "ក្រុម", kind: "select", options: lookups.categories.map((c) => ({ value: c.id, label: `${c.type === "income" ? "ចំណូល" : "ចំណាយ"} · ${c.name}` })) },
          { name: "account", label: "គណនី", kind: "select", options: lookups.accounts.map((a) => ({ value: a.id, label: a.name })) },
          { name: "party", label: "ភាគី", kind: "select", options: lookups.parties.map((p) => ({ value: p.id, label: p.name })) },
        ]}
      />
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
      <TxView
        rows={list.rows}
        lookups={lookups}
        rate={rate}
        userId={user.id}
        today={today()}
        allowNoProject={user.projectIds === null}
        perms={{ create: can(user, "tx.create"), edit: can(user, "tx.edit"), editAll: can(user, "tx.edit_all"), del: can(user, "tx.delete") }}
      />
      <div className="card -mt-px rounded-t-none">
        <Pagination page={page} total={list.total} size={SIZE} base={base} />
      </div>
    </>
  );
}
