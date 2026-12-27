import { requirePage } from "@/lib/auth";
import { q } from "@/lib/db";
import { today } from "@/lib/format";
import { RatesView } from "./rates-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "អត្រាប្តូរប្រាក់" };

export default async function Page() {
  await requirePage("rate.manage");
  const rows = await q<any>("SELECT e.id, e.rate_date, e.khr_per_usd::float AS rate, u.name AS by FROM exchange_rates e LEFT JOIN users u ON u.id=e.created_by ORDER BY e.rate_date DESC LIMIT 100");
  return <RatesView rows={rows} today={today()} />;
}
