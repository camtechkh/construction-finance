import { requirePage } from "@/lib/auth";
import { getSettings } from "@/lib/queries";
import { GeneralForm } from "./general-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "ការកំណត់ទូទៅ" };

export default async function Page() {
  await requirePage("settings.manage");
  const s = await getSettings();
  return <GeneralForm initial={{ company_name: s.company_name || "", company_address: s.company_address || "", company_phone: s.company_phone || "", company_email: s.company_email || "", company_logo: s.company_logo || "", report_footer: s.report_footer || "", lock_date: s.lock_date || "" }} />;
}
