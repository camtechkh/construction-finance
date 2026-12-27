import { PageHeader } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { getLookups, listProjects, scopeOf } from "@/lib/queries";
import { ProjectsView } from "./projects-view";

export const metadata = { title: "គម្រោង" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requirePage("project.view");
  const [rows, lookups] = await Promise.all([listProjects(scopeOf(user)), getLookups(user)]);
  return (
    <>
      <PageHeader title="គម្រោងសាងសង់" desc="គ្រប់គ្រងគម្រោង ថវិកា និងតាមដានចំណូលចំណាយតាមគម្រោង" />
      <ProjectsView rows={rows} canManage={can(user, "project.manage")} expenseCategories={lookups.categories.filter((c) => c.type === "expense" && c.active).map((c) => ({ id: c.id, name: c.name }))} />
    </>
  );
}
