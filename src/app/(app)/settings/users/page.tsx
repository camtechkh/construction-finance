import { requirePage } from "@/lib/auth";
import { q } from "@/lib/db";
import { UsersView } from "./users-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "អ្នកប្រើប្រាស់" };

export default async function Page() {
  const me = await requirePage("user.manage");
  const [users, projects] = await Promise.all([
    q<any>(`SELECT u.id, u.username, u.name, u.email, u.phone, u.role, u.active, u.last_login_at, u.must_change_password,
            COALESCE((SELECT array_agg(project_id) FROM user_projects WHERE user_id=u.id), '{}'::int[]) AS project_ids
            FROM users u ORDER BY u.active DESC, u.role, u.name`),
    q<any>("SELECT id, name FROM projects ORDER BY name"),
  ]);
  return <UsersView users={users.map((u) => ({ ...u, last_login_at: u.last_login_at ? new Date(u.last_login_at).toISOString() : null }))} projects={projects} meId={me.id} />;
}
