import { FilterBar } from "@/components/filter-bar";
import { ExportBar } from "@/components/export-bar";
import { PrintHeader } from "@/components/print-header";
import { PageHeader } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { q } from "@/lib/db";
import { PartiesView } from "./parties-view";

export const metadata = { title: "អតិថិជន និងអ្នកផ្គត់ផ្គង់" };
export const dynamic = "force-dynamic";

export default async function PartiesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePage("party.view");
  const sp = await searchParams;
  const params: any[] = [];
  const where: string[] = [];
  if (sp.type) (params.push(sp.type), where.push(`p.type=$${params.length}`));
  if (sp.q) (params.push(`%${sp.q}%`), where.push(`(p.name ILIKE $${params.length} OR p.phone ILIKE $${params.length})`));
  const rows = await q<any>(
    `SELECT p.*, COALESCE(SUM(CASE WHEN t.type='income' THEN t.amount_usd END),0)::float AS income,
            COALESCE(SUM(CASE WHEN t.type='expense' THEN t.amount_usd END),0)::float AS expense, count(t.id)::int AS tx_count
     FROM parties p LEFT JOIN transactions t ON t.party_id=p.id
     ${where.length ? "WHERE " + where.join(" AND ") : ""} GROUP BY p.id ORDER BY p.active DESC, p.name`,
    params
  );
  return (
    <>
      <PageHeader title="អតិថិជន / អ្នកផ្គត់ផ្គង់ / ជាង" desc="បញ្ជីភាគីដែលទាក់ទងនឹងប្រតិបត្តិការ">
        <ExportBar title="បញ្ជីភាគី" />
      </PageHeader>
      <FilterBar presets={false} fields={[{ name: "q", label: "ស្វែងរក", kind: "search" }, { name: "type", label: "ប្រភេទ", kind: "select", options: [{ value: "client", label: "អតិថិជន/ម្ចាស់ការ" }, { value: "supplier", label: "អ្នកផ្គត់ផ្គង់" }, { value: "worker", label: "ជាង/កម្មករ" }, { value: "other", label: "ផ្សេងៗ" }] }]} />
      <div id="print-area" className="bg-white">
        <PrintHeader title="បញ្ជីអតិថិជន / អ្នកផ្គត់ផ្គង់ / ជាង" />
        <PartiesView rows={rows} canManage={can(user, "party.manage")} />
      </div>
    </>
  );
}
