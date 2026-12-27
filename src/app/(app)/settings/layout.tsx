import { redirect } from "next/navigation";
import { SettingsTabs } from "./tabs";
import { PageHeader } from "@/components/ui";
import { can, getCurrentUser } from "@/lib/auth";
import { TABS } from "./tabs-config";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const tabs = TABS.filter((t) => can(user, t.perm)).map(({ href, label }) => ({ href, label }));
  if (!tabs.length) redirect("/forbidden");
  return (
    <>
      <PageHeader title="ការកំណត់" desc="កំណត់ប្រព័ន្ធ អ្នកប្រើប្រាស់ សិទ្ធិ និងទិន្នន័យ" />
      <SettingsTabs tabs={tabs} />
      {children}
    </>
  );
}
