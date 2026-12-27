export type Currency = "USD" | "KHR";

export function fmtNum(n: number | null | undefined, d = 2): string {
  const v = Number(n ?? 0);
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number.isFinite(v) ? v : 0);
}
export function fmtUSD(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  return (v < 0 ? "-" : "") + "$" + fmtNum(Math.abs(v), 2);
}
export function fmtKHR(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  return (v < 0 ? "-" : "") + "៛" + fmtNum(Math.abs(v), 0);
}
export function fmtMoney(n: number | null | undefined, cur: Currency | string): string {
  return cur === "KHR" ? fmtKHR(n) : fmtUSD(n);
}
export function fmtPct(n: number | null | undefined, d = 1): string {
  return fmtNum((n ?? 0) * 100, d) + "%";
}
export const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 'YYYY-MM-DD' -> 'DD-Mmm-YYYY' (ឧ. 27-Dec-2026) */
export function fmtDate(s: string | null | undefined): string {
  if (!s) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return m ? `${m[3]}-${EN_MONTHS[Number(m[2]) - 1]}-${m[1]}` : s;
}
/** បូក/ដកថ្ងៃ លើ 'YYYY-MM-DD' */
export function addDays(d: string, n: number): string {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
/** ថ្ងៃចន្ទ នៃសប្តាហ៍ */
export function weekStart(d: string): string {
  const dow = new Date(d + "T00:00:00Z").getUTCDay(); // 0=Sun
  return addDays(d, -((dow + 6) % 7));
}
export function monthEnd(d: string): string {
  const [y, m] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}
export const KH_MONTHS = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
/** '2026-12' -> 'ធ្នូ 2026' */
export function monthLabel(ym: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(ym);
  if (!m) return ym;
  return `${KH_MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}
export function shortMonth(ym: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(ym);
  return m ? `${KH_MONTHS[Number(m[2]) - 1]} ${m[1].slice(2)}` : ym;
}
/** ថ្ងៃនេះ តាមម៉ោងភ្នំពេញ (YYYY-MM-DD) */
export function today(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Phnom_Penh" });
}
export function monthStart(d = today()): string {
  return d.slice(0, 7) + "-01";
}
export function yearStart(d = today()): string {
  return d.slice(0, 4) + "-01-01";
}
export function fmtDateTime(s: string | Date | null | undefined): string {
  if (!s) return "";
  const d = typeof s === "string" ? new Date(s) : s;
  if (isNaN(d.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Phnom_Penh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).map((p) => [p.type, p.value])
  );
  return `${parts.day}-${EN_MONTHS[Number(parts.month) - 1]}-${parts.year} ${parts.hour}:${parts.minute}`;
}
export function toUSD(amount: number, currency: Currency, rate: number): number {
  if (currency === "USD") return round2(amount);
  return round2(amount / (rate || 1));
}
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export const STATUS_LABEL: Record<string, string> = {
  planning: "រៀបចំផែនការ",
  active: "កំពុងដំណើរការ",
  on_hold: "ផ្អាក",
  completed: "បានបញ្ចប់",
  cancelled: "បោះបង់",
};
export const STATUS_COLOR: Record<string, string> = {
  planning: "bg-slate-100 text-slate-700",
  active: "bg-emerald-100 text-emerald-700",
  on_hold: "bg-amber-100 text-amber-700",
  completed: "bg-blue-100 text-blue-700",
  cancelled: "bg-rose-100 text-rose-700",
};
export const TYPE_LABEL = { income: "ចំណូល", expense: "ចំណាយ" } as const;
export const ACCOUNT_TYPE_LABEL: Record<string, string> = { cash: "សាច់ប្រាក់", bank: "ធនាគារ", wallet: "កាបូបអេឡិចត្រូនិក" };
export const PARTY_TYPE_LABEL: Record<string, string> = { client: "អតិថិជន/ម្ចាស់ការ", supplier: "អ្នកផ្គត់ផ្គង់", worker: "កម្មករ/ជាងម៉ៅការ", other: "ផ្សេងៗ" };
