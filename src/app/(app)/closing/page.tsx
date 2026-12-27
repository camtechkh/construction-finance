import Link from "next/link";
import { ExportBar } from "@/components/export-bar";
import { PrintHeader } from "@/components/print-header";
import { Empty, PageHeader } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { getPeriodSummary } from "@/lib/balance";
import { addDays, fmtDate, fmtMoney, fmtNum, fmtUSD, monthEnd, monthStart, today, weekStart, yearStart } from "@/lib/format";
import { getSettings, scopeOf } from "@/lib/queries";
import { CloseControls, PeriodPicker } from "./controls";

export const metadata = { title: "បិទបញ្ជី" };
export const dynamic = "force-dynamic";

const ok = (v?: string | string[]) => {
  const x = Array.isArray(v) ? v[0] : v;
  return x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : undefined;
};

export default async function ClosingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePage("report.view");
  const sp = await searchParams;
  const t = today();
  const lastMonthEnd = addDays(monthStart(t), -1);
  const wk = weekStart(t);
  const presets: { id: string; label: string; from: string; to: string }[] = [
    { id: "today", label: "ថ្ងៃនេះ", from: t, to: t },
    { id: "yesterday", label: "ម្សិលមិញ", from: addDays(t, -1), to: addDays(t, -1) },
    { id: "week", label: "សប្តាហ៍នេះ", from: wk, to: addDays(wk, 6) },
    { id: "lastweek", label: "សប្តាហ៍មុន", from: addDays(wk, -7), to: addDays(wk, -1) },
    { id: "month", label: "ខែនេះ", from: monthStart(t), to: monthEnd(t) },
    { id: "lastmonth", label: "ខែមុន", from: monthStart(lastMonthEnd), to: lastMonthEnd },
    { id: "year", label: "ឆ្នាំនេះ", from: yearStart(t), to: `${t.slice(0, 4)}-12-31` },
  ];
  let from = ok(sp.from);
  let to = ok(sp.to);
  const active = presets.find((p) => p.id === sp.p);
  if (active) ({ from, to } = active);
  if (!from || !to) ({ from, to } = presets[4]);
  if (from > to) [from, to] = [to, from];
  const matched = presets.find((p) => p.from === from && p.to === to);

  const [sum, settings] = await Promise.all([getPeriodSummary(from, to, scopeOf(user)), getSettings()]);
  const lock = settings.lock_date || "";
  const isAdmin = can(user, "settings.manage");
  const incCats = sum.byCategory.filter((c) => c.type === "income");
  const expCats = sum.byCategory.filter((c) => c.type === "expense");
  const net = sum.incomeUsd - sum.expenseUsd;
  const periodText = from === to ? fmtDate(from) : `${fmtDate(from)} → ${fmtDate(to)}`;
  const showBalance = can(user, "account.view");

  return (
    <>
      <PageHeader title="បិទបញ្ជី" desc="សង្ខេបលទ្ធផលតាមថ្ងៃ សប្តាហ៍ ខែ ឆ្នាំ ឬចន្លោះកាលបរិច្ឆេទ ហើយអាចចាក់សោមិនឲ្យកែទៀត">
        <ExportBar title="បិទបញ្ជី" />
      </PageHeader>

      <div className="no-print card mb-4 overflow-hidden">
        <div className="bg-gradient-to-r from-brand-950 to-brand-700 px-5 py-4 text-white">
          <div className="text-xs font-semibold text-blue-200">រយៈពេលដែលបានជ្រើស</div>
          <div className="num text-2xl font-bold">{periodText}</div>
          {matched && <div className="mt-0.5 text-sm text-accent-400">{matched.label}</div>}
        </div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <Link key={p.id} href={`/closing?p=${p.id}`} className={`tab border ${matched?.id === p.id ? "tab-active border-brand-600" : "border-slate-200 bg-white"}`}>
                {p.label}
              </Link>
            ))}
          </div>
          <PeriodPicker from={from} to={to} />
        </div>
      </div>

      <div id="print-area" className="bg-white">
        <PrintHeader title="របាយការណ៍បិទបញ្ជី" subtitle={periodText} />
        <div className="grid gap-4 p-1 sm:grid-cols-3">
          <div className="card border-l-4 border-l-emerald-500 px-5 py-4">
            <div className="text-xs font-semibold text-slate-500">ចំណូលសរុប</div>
            <div className="num text-2xl font-bold text-emerald-700">{fmtUSD(sum.incomeUsd)}</div>
          </div>
          <div className="card border-l-4 border-l-rose-500 px-5 py-4">
            <div className="text-xs font-semibold text-slate-500">ចំណាយសរុប</div>
            <div className="num text-2xl font-bold text-rose-600">{fmtUSD(sum.expenseUsd)}</div>
          </div>
          <div className="card border-l-4 border-l-brand-600 px-5 py-4">
            <div className="text-xs font-semibold text-slate-500">លទ្ធផលសុទ្ធ ({sum.count} ប្រតិបត្តិការ)</div>
            <div className={`num text-2xl font-bold ${net < 0 ? "text-rose-600" : "text-brand-700"}`}>{fmtUSD(net)}</div>
          </div>
        </div>

        {showBalance && (
          <div className="card m-1 mt-4 overflow-hidden">
            <h2 className="px-4 py-3 font-bold text-brand-950">⚖️ សមតុល្យលុយ ដើមគ្រា → ចុងគ្រា</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead>
                  <tr>
                    <th className="th">រូបិយប័ណ្ណ</th>
                    <th className="th text-right">សមតុល្យដើមគ្រា</th>
                    <th className="th text-right">ចំណូល</th>
                    <th className="th text-right">ចំណាយ</th>
                    <th className="th text-right">សមតុល្យចុងគ្រា</th>
                  </tr>
                </thead>
                <tbody>
                  {sum.cur.map((c) => (
                    <tr key={c.currency}>
                      <td className="td font-semibold">{c.currency === "USD" ? "ដុល្លារ ($)" : "រៀល (៛)"}</td>
                      <td className="td num text-right">{fmtMoney(c.opening, c.currency)}</td>
                      <td className="td num text-right text-emerald-700">+{fmtMoney(c.income, c.currency)}</td>
                      <td className="td num text-right text-rose-600">−{fmtMoney(c.expense, c.currency)}</td>
                      <td className={`td num text-right text-lg font-bold ${c.closing < 0 ? "text-rose-600" : ""}`}>{fmtMoney(c.closing, c.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-4 p-1 lg:grid-cols-2">
          {[
            { title: "⬇️ ចំណូលតាមក្រុម", rows: incCats, total: sum.incomeUsd, tone: "bg-emerald-500" },
            { title: "⬆️ ចំណាយតាមក្រុម", rows: expCats, total: sum.expenseUsd, tone: "bg-rose-500" },
          ].map((g) => (
            <div key={g.title} className="card overflow-hidden">
              <h2 className="px-4 py-3 font-bold text-brand-950">{g.title}</h2>
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">ក្រុម</th>
                    <th className="th text-right">ចំនួន ($)</th>
                    <th className="th w-[34%]">ភាគរយ</th>
                  </tr>
                </thead>
                <tbody>
                  {g.rows.map((c) => (
                    <tr key={c.name}>
                      <td className="td">
                        <i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: c.color }} />
                        {c.name} <span className="text-xs text-slate-400">({c.count})</span>
                      </td>
                      <td className="td num text-right font-semibold">{fmtUSD(c.usd)}</td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded bg-slate-100">
                            <div className={`h-full ${g.tone}`} style={{ width: `${g.total ? (c.usd / g.total) * 100 : 0}%` }} />
                          </div>
                          <span className="num w-12 text-right text-xs">{fmtNum(g.total ? (c.usd / g.total) * 100 : 0, 1)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!g.rows.length && <Empty text="គ្មានទិន្នន័យ" />}
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 p-1 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <h2 className="px-4 py-3 font-bold text-brand-950">🏗️ តាមគម្រោង</h2>
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">គម្រោង</th>
                  <th className="th text-right">ចំណូល</th>
                  <th className="th text-right">ចំណាយ</th>
                  <th className="th text-right">សុទ្ធ</th>
                </tr>
              </thead>
              <tbody>
                {sum.byProject.map((p) => (
                  <tr key={p.name}>
                    <td className="td">{p.name}</td>
                    <td className="td num text-right text-emerald-700">{fmtUSD(p.income)}</td>
                    <td className="td num text-right text-rose-600">{fmtUSD(p.expense)}</td>
                    <td className="td num text-right font-bold">{fmtUSD(p.income - p.expense)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!sum.byProject.length && <Empty text="គ្មានទិន្នន័យ" />}
          </div>
          <div className="card overflow-hidden">
            <h2 className="px-4 py-3 font-bold text-brand-950">📅 តាមថ្ងៃ</h2>
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">ថ្ងៃ</th>
                  <th className="th text-right">ចំណូល</th>
                  <th className="th text-right">ចំណាយ</th>
                  <th className="th text-right">សុទ្ធ</th>
                </tr>
              </thead>
              <tbody>
                {sum.daily.map((d) => (
                  <tr key={d.day}>
                    <td className="td num">{fmtDate(d.day)}</td>
                    <td className="td num text-right text-emerald-700">{fmtUSD(d.income)}</td>
                    <td className="td num text-right text-rose-600">{fmtUSD(d.expense)}</td>
                    <td className="td num text-right font-bold">{fmtUSD(d.income - d.expense)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!sum.daily.length && <Empty text="គ្មានទិន្នន័យ" />}
          </div>
        </div>
      </div>

      <div className="no-print card mt-4 overflow-hidden">
        <div className={`flex flex-wrap items-center gap-3 px-5 py-4 ${lock ? "bg-amber-50" : "bg-slate-50"}`}>
          <div className="text-3xl">{lock ? "🔒" : "🔓"}</div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-brand-950">{lock ? `បានបិទបញ្ជីដល់ថ្ងៃ ${fmtDate(lock)}` : "មិនទាន់បិទបញ្ជីទេ"}</div>
            <div className="text-sm text-slate-600">ប្រតិបត្តិការនៅថ្ងៃ ឬមុនថ្ងៃដែលបានបិទ នឹងមិនអាចបន្ថែម កែ ឬលុបបានទេ (លើកលែងតែ Admin)។</div>
          </div>
          {isAdmin && <CloseControls to={to} lock={lock} />}
        </div>
      </div>
    </>
  );
}
