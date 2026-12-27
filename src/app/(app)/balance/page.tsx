import { ExportBar } from "@/components/export-bar";
import { PrintHeader } from "@/components/print-header";
import { Empty, PageHeader } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { getBalances } from "@/lib/balance";
import { q } from "@/lib/db";
import { fmtMoney, fmtUSD, monthLabel } from "@/lib/format";
import { getCurrentRate } from "@/lib/queries";
import { OpeningForm } from "./opening-form";

export const metadata = { title: "សមតុល្យលុយ" };
export const dynamic = "force-dynamic";

export default async function BalancePage() {
  const user = await requirePage("account.view");
  const [bal, rate, monthly] = await Promise.all([
    getBalances(),
    getCurrentRate(),
    q<any>(`SELECT to_char(tx_date,'YYYY-MM') AS ym,
        COALESCE(SUM(CASE WHEN currency='USD' AND type='income' THEN amount END),0)::float AS in_usd,
        COALESCE(SUM(CASE WHEN currency='USD' AND type='expense' THEN amount END),0)::float AS out_usd,
        COALESCE(SUM(CASE WHEN currency='KHR' AND type='income' THEN amount END),0)::float AS in_khr,
        COALESCE(SUM(CASE WHEN currency='KHR' AND type='expense' THEN amount END),0)::float AS out_khr
      FROM transactions GROUP BY 1 ORDER BY 1`),
  ]);
  const usd = bal.find((b) => b.currency === "USD")!;
  const khr = bal.find((b) => b.currency === "KHR")!;
  let ru = usd.opening, rk = khr.opening;
  const rows = monthly.map((m) => {
    ru += m.in_usd - m.out_usd;
    rk += m.in_khr - m.out_khr;
    return { ...m, bal_usd: ru, bal_khr: rk };
  });
  const totalUsd = usd.balance + khr.balance / rate;

  return (
    <>
      <PageHeader title="សមតុល្យលុយ (លំនឹងលុយ)" desc="លុយនៅសល់ = សមតុល្យដើម + ចំណូលសរុប − ចំណាយសរុប (បំបែកតាមរូបិយប័ណ្ណ)">
        <ExportBar title="សមតុល្យលុយ" />
      </PageHeader>
      <div id="print-area" className="bg-white">
        <PrintHeader title="របាយការណ៍សមតុល្យលុយ" subtitle={`អត្រា $1 = ៛${rate.toLocaleString("en-US")}`} />
        <div className="grid gap-4 p-1 md:grid-cols-2">
          {bal.map((b) => (
            <div key={b.currency} className="card overflow-hidden">
              <div className={`px-5 py-3 text-sm font-bold text-white ${b.currency === "USD" ? "bg-brand-600" : "bg-emerald-700"}`}>{b.currency === "USD" ? "💵 លុយដុល្លារ ($)" : "💴 លុយរៀល (៛)"}</div>
              <div className="p-5">
                <div className="text-xs font-semibold text-slate-500">សមតុល្យបច្ចុប្បន្ន</div>
                <div className={`num text-3xl font-bold ${b.balance < 0 ? "text-rose-600" : "text-slate-900"}`}>{fmtMoney(b.balance, b.currency)}</div>
                <table className="mt-4 w-full text-sm">
                  <tbody>
                    <tr><td className="td">សមតុល្យដើម</td><td className="td num text-right">{fmtMoney(b.opening, b.currency)}</td></tr>
                    <tr><td className="td">ចំណូលសរុប</td><td className="td num text-right text-emerald-700">+{fmtMoney(b.income, b.currency)}</td></tr>
                    <tr><td className="td">ចំណាយសរុប</td><td className="td num text-right text-rose-600">−{fmtMoney(b.expense, b.currency)}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
        <div className="card m-1 mt-4 flex flex-wrap items-center justify-between gap-2 border-l-4 border-l-accent-500 px-5 py-4">
          <div className="font-bold text-brand-950">សរុបទាំងពីររូបិយប័ណ្ណ (គិតជាដុល្លារ)</div>
          <div className={`num text-2xl font-bold ${totalUsd < 0 ? "text-rose-600" : "text-brand-700"}`}>{fmtUSD(totalUsd)}</div>
        </div>
        <div className="card m-1 mt-4 overflow-hidden">
          <h2 className="px-4 py-3 font-bold text-brand-950">សមតុល្យតាមខែ (បូកបន្តបន្ទាប់)</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr>
                  <th className="th">ខែ</th>
                  <th className="th text-right">ចំណូល $</th>
                  <th className="th text-right">ចំណាយ $</th>
                  <th className="th text-right">សមតុល្យ $</th>
                  <th className="th text-right">ចំណូល ៛</th>
                  <th className="th text-right">ចំណាយ ៛</th>
                  <th className="th text-right">សមតុល្យ ៛</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.ym}>
                    <td className="td font-semibold">{monthLabel(r.ym)}</td>
                    <td className="td num text-right text-emerald-700">{fmtUSD(r.in_usd)}</td>
                    <td className="td num text-right text-rose-600">{fmtUSD(r.out_usd)}</td>
                    <td className="td num text-right font-bold">{fmtUSD(r.bal_usd)}</td>
                    <td className="td num text-right text-emerald-700">{fmtMoney(r.in_khr, "KHR")}</td>
                    <td className="td num text-right text-rose-600">{fmtMoney(r.out_khr, "KHR")}</td>
                    <td className="td num text-right font-bold">{fmtMoney(r.bal_khr, "KHR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty />}
          </div>
        </div>
      </div>
      {can(user, "account.manage") && <OpeningForm usd={usd.opening} khr={khr.opening} />}
    </>
  );
}
