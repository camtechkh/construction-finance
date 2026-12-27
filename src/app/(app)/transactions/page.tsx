import { TxPage } from "./tx-page";

export const metadata = { title: "ប្រតិបត្តិការទាំងអស់" };
export const dynamic = "force-dynamic";

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <TxPage searchParams={searchParams} />;
}
