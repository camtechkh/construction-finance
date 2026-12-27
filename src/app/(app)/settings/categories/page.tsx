import { requirePage } from "@/lib/auth";
import { q } from "@/lib/db";
import { CategoriesView } from "./categories-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "ក្រុមចំណូលចំណាយ" };

export default async function Page() {
  await requirePage("category.manage");
  const rows = await q<any>("SELECT c.id, c.type, c.name, c.color, c.active, count(t.id)::int AS tx_count FROM categories c LEFT JOIN transactions t ON t.category_id=c.id GROUP BY c.id ORDER BY c.type DESC, c.sort, c.name");
  return <CategoriesView rows={rows} />;
}
