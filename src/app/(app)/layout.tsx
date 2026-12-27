import { redirect } from "next/navigation";
import { Shell, type NavItem } from "@/components/shell";
import { can, getCurrentUser } from "@/lib/auth";
import { ROLES, type Permission } from "@/lib/permissions";
import { getCurrentRate, getSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

const NAV: (NavItem & { perms: Permission[] })[] = [
  { href: "/dashboard", label: "ផ្ទាំងគ្រប់គ្រង", icon: "📊", perms: ["dashboard.view"] },
  { href: "/transactions", label: "ចំណូល ចំណាយ", icon: "💵", perms: ["tx.view"] },
  { href: "/projects", label: "គម្រោង", icon: "🏗️", perms: ["project.view"] },
  { href: "/accounts", label: "គណនីលុយ", icon: "🏦", perms: ["account.view"] },
  { href: "/transfers", label: "ផ្ទេរលុយ", icon: "🔁", perms: ["transfer.view"] },
  { href: "/parties", label: "អតិថិជន/អ្នកផ្គត់ផ្គង់", icon: "👥", perms: ["party.view"] },
  { href: "/reports", label: "របាយការណ៍", icon: "📑", perms: ["report.view"] },
  { href: "/settings", label: "ការកំណត់", icon: "⚙️", perms: ["settings.manage", "user.manage", "category.manage", "rate.manage", "audit.view", "data.import", "data.backup"] },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [settings, rate] = await Promise.all([getSettings(), getCurrentRate()]);
  const nav = NAV.filter((n) => n.perms.some((p) => can(user, p))).map(({ perms, ...n }) => (void perms, n));
  return (
    <Shell nav={nav} user={{ name: user.name, roleLabel: ROLES[user.role].label, username: user.username }} company={settings.company_name || ""} rate={rate} locked={user.mustChangePassword}>
      {children}
    </Shell>
  );
}
