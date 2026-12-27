import { PageHeader } from "@/components/ui";
import { can, requirePage } from "@/lib/auth";
import { getAccountsWithBalances } from "@/lib/queries";
import { AccountsView } from "./accounts-view";

export const metadata = { title: "គណនីលុយ" };
export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const user = await requirePage("account.view");
  const rows = await getAccountsWithBalances();
  return (
    <>
      <PageHeader title="គណនីលុយ" desc="សាច់ប្រាក់ ធនាគារ និងកាបូបអេឡិចត្រូនិក — សមតុល្យគណនាដោយស្វ័យប្រវត្តិ" />
      <AccountsView rows={rows} canManage={can(user, "account.manage")} canReport={can(user, "report.view")} />
    </>
  );
}
