import Link from "next/link";
import { notFound } from "next/navigation";
import { Donut, MonthlyChart } from "@/components/charts";
import { PageHeader, ProgressBar, StatCard, StatusBadge, Money, TypeBadge, Empty } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { fmtDate, fmtMoney, fmtNum, fmtUSD } from "@/lib/format";
import { q } from "@/lib/db";
import { getDashboard, getProject, getProjectBudgets, scopeOf } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "លម្អិតគម្រោង" };
}

export default async function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("project.view");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const scope = scopeOf(user);
  const p = await getProject(id, scope);
  if (!p) notFound();
  const [d, budgets, team] = await Promise.all([
    getDashboard({ projectId: id }, scope),
    getProjectBudgets(id),
    can(user, "user.manage") ? q<{ name: string; role: string }>("SELECT u.name, u.role FROM user_projects up JOIN users u ON u.id=up.user_id WHERE up.project_id=$1 ORDER BY u.name", [id]) : Promise.resolve([]),
  ]);
  const balance = p.income - p.expense;
  const used = p.budget > 0 ? p.expense / p.budget : null;
  const expCats = d.byCategory.filter((c) => c.type === "expense");
  const receivable = p.contract_value > 0 ? p.contract_value - p.income : null;

  return (
    <>
      <PageHeader title={p.name} desc={[p.code, p.client_name, p.location].filter(Boolean).join(" · ")}>
        <StatusBadge status={p.status} />
        <Link href="/projects" className="btn-ghost">
          ← គម្រោងទាំងអស់
        </Link>
        {can(user, "tx.view") && (
          <Link href={`/transactions?project=${p.id}`} className="btn-primary">
            មើលប្រតិបត្តិការ
          </Link>
        )}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="⬇️" tone="green" label="ចំណូលបានទទួល" value={fmtUSD(p.income)} sub={p.contract_value > 0 ? `កិច្ចសន្យា ${fmtUSD(p.contract_value)}` : undefined} />
        <StatCard icon="⬆️" tone="red" label="ចំណាយសរុប" value={fmtUSD(p.expense)} sub={`${p.tx_count} ប្រតិបត្តិការ`} />
        <StatCard icon="⚖️" tone={balance >= 0 ? "blue" : "red"} label="សមតុល្យ" value={fmtUSD(balance)} sub={receivable != null ? `នៅខ្វះពីអតិថិជន ${fmtUSD(Math.max(0, receivable))}` : undefined} />
        <StatCard icon="🎯" tone={used != null && used > 1 ? "red" : "amber"} label="ថវិកា" value={p.budget > 0 ? fmtUSD(p.budget) : "—"} sub={used != null ? `ប្រើបាន ${fmtNum(used * 100, 1)}% · នៅសល់ ${fmtUSD(p.budget - p.expense)}` : "មិនទាន់កំណត់ថវិកា"} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="card p-4 xl:col-span-2">
          <h2 className="mb-2 font-bold text-brand-950">ចំណូល និងចំណាយប្រចាំខែ</h2>
          <MonthlyChart data={d.monthly} />
        </div>
        <div className="card p-4">
          <h2 className="mb-3 font-bold text-brand-950">ចំណាយតាមក្រុម</h2>
          <Donut data={expCats} total={p.expense} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <div className="card overflow-hidden xl:col-span-3">
          <h2 className="px-4 pt-4 font-bold text-brand-950">ថវិកា ធៀបចំណាយជាក់ស្តែង (តាមក្រុម)</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead>
                <tr>
                  <th className="th">ក្រុមចំណាយ</th>
                  <th className="th text-right">ថវិកា</th>
                  <th className="th text-right">ចំណាយជាក់ស្តែង</th>
                  <th className="th text-right">នៅសល់</th>
                  <th className="th">ប្រើប្រាស់</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {budgets.map((b) => (
                  <tr key={b.category_id}>
                    <td className="td">
                      <i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: b.color }} />
                      {b.category_name}
                    </td>
                    <td className="td num text-right">{b.budget > 0 ? fmtUSD(b.budget) : "—"}</td>
                    <td className="td num text-right">{fmtUSD(b.actual)}</td>
                    <td className="td text-right">{b.budget > 0 ? <Money v={b.budget - b.actual} /> : "—"}</td>
                    <td className="td">{b.budget > 0 ? <ProgressBar value={b.actual / b.budget} /> : <span className="text-xs text-slate-400">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!budgets.length && <Empty />}
          </div>
          {team.length > 0 && (
            <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
              <b>អ្នកទទួលបន្ទុក/មានសិទ្ធិ៖</b> {team.map((t) => t.name).join(", ")}
            </div>
          )}
        </div>
        <div className="card xl:col-span-2">
          <h2 className="px-4 pt-4 font-bold text-brand-950">ប្រតិបត្តិការថ្មីៗ</h2>
          <ul className="mt-2 divide-y divide-slate-100">
            {d.recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                <TypeBadge type={t.type} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{t.description || t.category_name}</div>
                  <div className="text-xs text-slate-500">
                    {fmtDate(t.tx_date)} · {t.category_name}
                  </div>
                </div>
                <div className={`num text-sm font-bold ${t.type === "income" ? "text-emerald-700" : "text-rose-600"}`}>{fmtMoney(t.amount, t.currency)}</div>
              </li>
            ))}
          </ul>
          {!d.recent.length && <Empty />}
        </div>
      </div>
    </>
  );
}
