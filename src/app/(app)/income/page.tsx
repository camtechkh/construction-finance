import { TxPage } from "../transactions/tx-page";

export const metadata = { title: "ចំណូល" };
export const dynamic = "force-dynamic";

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <TxPage searchParams={searchParams} type="income" />;
}
