import type { TxFilter } from "./queries";
import type { ReportParams } from "./reports";

type SP = Record<string, string | string[] | undefined>;
const s = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const n = (v: string | string[] | undefined) => {
  const x = Number(s(v));
  return Number.isInteger(x) && x > 0 ? x : undefined;
};
const d = (v: string | string[] | undefined) => {
  const x = s(v);
  return x && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : undefined;
};

export function parseTxFilter(sp: SP): TxFilter {
  const type = s(sp.type);
  const cur = s(sp.currency);
  return {
    from: d(sp.from),
    to: d(sp.to),
    projectId: n(sp.project),
    type: type === "income" || type === "expense" ? type : undefined,
    categoryId: n(sp.category),
    accountId: n(sp.account),
    partyId: n(sp.party),
    currency: cur === "USD" || cur === "KHR" ? cur : undefined,
    sender: s(sp.sender)?.slice(0, 120),
    receiver: s(sp.receiver)?.slice(0, 120),
    q: s(sp.q)?.slice(0, 80),
  };
}

export function parseReportParams(sp: SP): ReportParams {
  const type = s(sp.type);
  return {
    from: d(sp.from),
    to: d(sp.to),
    projectId: n(sp.project),
    accountId: n(sp.account),
    partyId: n(sp.party),
    type: type === "income" || type === "expense" ? type : undefined,
  };
}
export const pageNum = (v: string | string[] | undefined) => Math.max(1, Number(s(v)) || 1);
