import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { q, one } from "@/lib/db";
import { ROLES } from "@/lib/permissions";
import { ProfileForms } from "./profile-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "ប្រវត្តិរូបខ្ញុំ" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ force?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;
  const row = await one<any>("SELECT email, phone FROM users WHERE id=$1", [user.id]);
  void q;
  return (
    <>
      <PageHeader title="ប្រវត្តិរូបខ្ញុំ" desc={`${user.username} · ${ROLES[user.role].label}`} />
      {user.mustChangePassword && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
          🔐 សូមប្តូរពាក្យសម្ងាត់ថ្មី មុនពេលប្រើប្រាស់ប្រព័ន្ធ។ {sp.force ? "(ចាំបាច់ សម្រាប់សុវត្ថិភាព)" : ""}
        </div>
      )}
      <ProfileForms name={user.name} email={row?.email || ""} phone={row?.phone || ""} forced={user.mustChangePassword} />
    </>
  );
}
