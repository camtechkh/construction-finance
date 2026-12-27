import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { Donut, MonthlyChart } from "@/components/charts";
import { Empty, Money, PageHeader, ProgressBar, StatCard, StatusBadge, TypeBadge } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { fmtDate, fmtKHR, fmtMoney, fmtNum, fmtUSD } from "@/lib/format";
import { parseTxFilter } from "@/lib/params";
import { getAccountsWithBalances, getCurrentRate, getDashboard, getLookups, scopeOf } from "@/lib/queries";

export const metadata = { title: "ផ្ទាំងគ្រប់គ្រង" };
export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePage("dashboard.view");
  const sp = await searchParams;
  const f = parseTxFilter(sp);
  const scope = scopeOf(user);
  const [d, lookups, rate, accounts] = await Promise.all([
    getDashboard(f, scope),
    getLookups(user),
    getCurrentRate(),
    can(user, "account.view") ? getAccountsWithBalances() : Promise.resolve([]),
  ]);
  const { totals, monthly, byCategory, byProject, recent, budget } = d;
  const balance = totals.income - totals.expense;
  const expCats = byCategory.filter((c) => c.type === "expense");
  const incCats = byCategory.filter((c) => c.type === "income");
  const budgetUsed = budget.budget > 0 ? budget.expense_all / budget.budget : null;
  const over = byProject.filter((p: any) => p.budget > 0 && p.expense_all > p.budget);
  const near = byProject.filter((p: any) => p.budget > 0 && p.expense_all <= p.budget && p.expense_all / p.budget >= 0.9);
  const activeAccounts = accounts.filter((a) => a.active);
  const totalCashUSD = activeAccounts.reduce((s, a) => s + (a.currency === "KHR" ? a.balance / rate : a.balance), 0);

  return (
    <>
      <PageHeader title="ផ្ទាំងគ្រប់គ្រង" desc="ទិដ្ឋភាពរួមនៃចំណូល ចំណាយ និងថវិកាគម្រោង (គិតជាដុល្លារ $)" />
      <FilterBar
        fields={[
          { name: "from", label: "ពីថ្ងៃ", kind: "date" },
          { name: "to", label: "ដល់ថ្ងៃ", kind: "date" },
          { name: "project", label: "គម្រោង", kind: "select", allLabel: scope ? "គម្រោងទាំងអស់របស់ខ្ញុំ" : "គ្រប់គម្រោង", options: lookups.projects.map((p) => ({ value: p.id, label: p.name })) },
        ]}
      />

      {(over.length > 0 || near.length > 0) && (
        <div className="mb-4 space-y-2">
          {over.map((p: any) => (
            <div key={p.id} className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
              🚨 <b>{p.name}</b> ចំណាយលើសថវិកា {fmtUSD(p.expense_all - p.budget)} (ថវិកា {fmtUSD(p.budget)} · ចំណាយ {fmtUSD(p.expense_all)})
            </div>
          ))}
          {near.map((p: any) => (
            <div key={p.id} className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              ⚠️ <b>{p.name}</b> ប្រើថវិកាបាន {fmtNum((p.expense_all / p.budget) * 100, 0)}% ហើយ
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="⬇️" tone="green" label="ចំណូលសរុប" value={fmtUSD(totals.income)} sub={`≈ ${fmtKHR(totals.income * rate)}`} />
        <StatCard icon="⬆️" tone="red" label="ចំណាយសរុប" value={fmtUSD(totals.expense)} sub={`≈ ${fmtKHR(totals.expense * rate)}`} />
        <StatCard icon="⚖️" tone={balance >= 0 ? "blue" : "red"} label="សមតុល្យ (ចំណូល − ចំណាយ)" value={fmtUSD(balance)} sub={`${fmtNum(totals.n, 0)} ប្រតិបត្តិការ`} />
        <StatCard
          icon="🎯"
          tone={budgetUsed != null && budgetUsed > 1 ? "red" : "amber"}
          label="ថវិកាគម្រោង (ចំណាយ/ថវិកា)"
          value={budgetUsed != null ? `${fmtNum(budgetUsed * 100, 1)}%` : "—"}
          sub={budget.budget > 0 ? `${fmtUSD(budget.expense_all)} / ${fmtUSD(budget.budget)}` : "មិនទាន់កំណត់ថវិកា"}
        />
      </div>

      {activeAccounts.length > 0 && (
        <div className="card mt-4 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-brand-950">🏦 សមតុល្យគណនីលុយ</h2>
            <span className="text-sm text-slate-500">
              សរុបប្រហែល <b className="num text-slate-800">{fmtUSD(totalCashUSD)}</b>
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {activeAccounts.map((a) => (
              <Link href={`/reports?tab=ledger&account=${a.id}`} key={a.id} className="rounded-lg border border-slate-200 p-3 transition hover:border-brand-300 hover:bg-brand-50/40">
                <div className="truncate text-xs font-semibold text-slate-500">{a.name}</div>
                <div className={`num text-lg font-bold ${a.balance < 0 ? "text-rose-600" : "text-slate-900"}`}>{fmtMoney(a.balance, a.currency)}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="card p-4 xl:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-bold text-brand-950">ចំណូល និងចំណាយប្រចាំខែ</h2>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1">
                <i className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                ចំណូល
              </span>
              <span className="flex items-center gap-1">
                <i className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                ចំណាយ
              </span>
            </div>
          </div>
          <MonthlyChart data={monthly} />
        </div>
        <div className="card p-4">
          <h2 className="mb-3 font-bold text-brand-950">ចំណាយតាមក្រុម</h2>
          <Donut data={expCats} total={totals.expense} />
          {incCats.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-sm font-bold text-brand-950">ចំណូលតាមក្រុម</h3>
              <ul className="space-y-1 text-sm">
                {incCats.map((c) => (
                  <li key={c.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate">
                      <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.color }} />
                      {c.name}
                    </span>
                    <span className="num font-semibold text-emerald-700">{fmtUSD(c.total)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <div className="card overflow-hidden xl:col-span-3">
          <div className="flex items-center justify-between px-4 pt-4">
            <h2 className="font-bold text-brand-950">សង្ខេបតាមគម្រោង</h2>
            <Link href="/projects" className="text-sm font-semibold text-brand-600 hover:underline">
              មើលទាំងអស់ →
            </Link>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr>
                  <th className="th">គម្រោង</th>
                  <th className="th text-right">ចំណូល</th>
                  <th className="th text-right">ចំណាយ</th>
                  <th className="th text-right">សមតុល្យ</th>
                  <th className="th">ថវិកាបានប្រើ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {byProject.map((p: any) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="td">
                      <Link href={`/projects/${p.id}`} className="font-semibold text-brand-700 hover:underline">
                        {p.name}
                      </Link>
                      <div className="mt-0.5">
                        <StatusBadge status={p.status} />
                      </div>
                    </td>
                    <td className="td num text-right text-emerald-700">{fmtUSD(p.income)}</td>
                    <td className="td num text-right text-rose-600">{fmtUSD(p.expense)}</td>
                    <td className="td text-right font-semibold">
                      <Money v={p.income - p.expense} />
                    </td>
                    <td className="td">{p.budget > 0 ? <ProgressBar value={p.expense_all / p.budget} /> : <span className="text-xs text-slate-400">គ្មានថវិកា</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!byProject.length && <Empty text="មិនទាន់មានគម្រោង" />}
          </div>
        </div>
        <div className="card xl:col-span-2">
          <div className="flex items-center justify-between px-4 pt-4">
            <h2 className="font-bold text-brand-950">ប្រតិបត្តិការថ្មីៗ</h2>
            <Link href="/transactions" className="text-sm font-semibold text-brand-600 hover:underline">
              មើលទាំងអស់ →
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-slate-100">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <TypeBadge type={t.type} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{t.description || t.category_name}</div>
                  <div className="truncate text-xs text-slate-500">
                    {fmtDate(t.tx_date)} · {t.project_name || "ទូទៅ"} · {t.category_name}
                  </div>
                </div>
                <div className={`num text-right text-sm font-bold ${t.type === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                  {t.type === "income" ? "+" : "−"}
                  {fmtMoney(t.amount, t.currency)}
                </div>
              </li>
            ))}
          </ul>
          {!recent.length && <Empty />}
        </div>
      </div>
    </>
  );
}
