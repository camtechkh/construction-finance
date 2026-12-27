import { redirect } from "next/navigation";
import { can, getCurrentUser } from "@/lib/auth";
import { TABS } from "./tabs-config";

export default async function SettingsIndex() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const t = TABS.find((x) => can(user, x.perm));
  redirect(t ? t.href : "/forbidden");
}
