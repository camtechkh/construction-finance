import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { audit, can, getCurrentUser } from "@/lib/auth";
import { allTransactions, scopeOf, type TxFilter } from "@/lib/queries";
import { buildReport, companyHeader, type Col, type ReportData } from "@/lib/reports";
import { fmtDate, fmtNum, fmtPct, today, TYPE_LABEL } from "@/lib/format";
import { parseTxFilter, parseReportParams } from "@/lib/params";

export const dynamic = "force-dynamic";

function cellValue(col: Col, v: any) {
  if (v == null || v === "") return null;
  if (col.type === "date") return fmtDate(v);
  if (col.type === "pct") return typeof v === "number" ? v : null;
  return v;
}

async function toWorkbook(rep: ReportData, header: Awaited<ReturnType<typeof companyHeader>>) {
  const wb = new ExcelJS.Workbook();
  wb.creator = header.name || "construction-finance";
  const ws = wb.addWorksheet(rep.title.slice(0, 28).replace(/[\\/*?:[\]]/g, " ") || "Report", { views: [{ state: "frozen", ySplit: 5 }], pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const n = Math.max(rep.columns.length, 1);
  ws.addRow([header.name]).font = { bold: true, size: 14 };
  ws.addRow([rep.title]).font = { bold: true, size: 12 };
  ws.addRow([rep.subtitle]).font = { italic: true, color: { argb: "FF555555" } };
  ws.addRow(["កាលបរិច្ឆេទបោះពុម្ព: " + fmtDate(today())]).font = { color: { argb: "FF555555" } };
  const hr = ws.addRow(rep.columns.map((c) => c.label));
  hr.font = { bold: true, color: { argb: "FFFFFFFF" } };
  hr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1743AE" } };
  hr.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  for (const r of rep.rows) {
    const row = ws.addRow(rep.columns.map((c) => cellValue(c, r[c.key])));
    row.eachCell((cell, i) => {
      const t = rep.columns[i - 1]?.type;
      if (t === "usd") cell.numFmt = '"$"#,##0.00;[Red]-"$"#,##0.00';
      else if (t === "num") cell.numFmt = "#,##0.00;[Red]-#,##0.00";
      else if (t === "pct") cell.numFmt = "0.0%";
      else if (t === "int") cell.numFmt = "#,##0";
    });
  }
  if (rep.totals) {
    const row = ws.addRow(rep.columns.map((c) => cellValue(c, rep.totals![c.key])));
    row.font = { bold: true };
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
    row.eachCell((cell, i) => {
      const t = rep.columns[i - 1]?.type;
      if (t === "usd") cell.numFmt = '"$"#,##0.00;[Red]-"$"#,##0.00';
      else if (t === "num") cell.numFmt = "#,##0.00;[Red]-#,##0.00";
      else if (t === "pct") cell.numFmt = "0.0%";
    });
  }
  rep.notes?.forEach((t) => ws.addRow([t]).font = { italic: true, color: { argb: "FF666666" } });
  ws.columns.forEach((c, i) => {
    const col = rep.columns[i];
    c.width = col?.type === "text" || !col?.type ? Math.max(16, Math.min(40, col?.label.length ? 24 : 16)) : 16;
  });
  ws.eachRow((row, i) => { if (i >= 5) row.border = { bottom: { style: "hair", color: { argb: "FFCCCCCC" } } }; });
  void n;
  return wb;
}

function toCsv(rep: ReportData): string {
  const esc = (s: any) => {
    const t = s == null ? "" : String(s);
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const fmt = (c: Col, v: any) => {
    if (v == null || v === "") return "";
    if (c.type === "date") return fmtDate(v);
    if (c.type === "pct") return typeof v === "number" ? fmtPct(v) : v;
    if (c.type === "usd" || c.type === "num") return typeof v === "number" ? v.toFixed(2) : v;
    return v;
  };
  const lines = [rep.columns.map((c) => esc(c.label)).join(",")];
  for (const r of rep.rows) lines.push(rep.columns.map((c) => esc(fmt(c, r[c.key]))).join(","));
  if (rep.totals) lines.push(rep.columns.map((c) => esc(fmt(c, rep.totals![c.key]))).join(","));
  return "\uFEFF" + lines.join("\r\n");
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return new NextResponse("Unauthorized", { status: 401 });
  if (!can(user, "report.export")) return new NextResponse("Forbidden", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const kind = sp.get("kind") || "";
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const header = await companyHeader();
  let rep: ReportData;

  if (kind === "transactions") {
    if (!can(user, "tx.view")) return new NextResponse("Forbidden", { status: 403 });
    const f: TxFilter = parseTxFilter(Object.fromEntries(sp.entries()));
    const rows = await allTransactions(f, scopeOf(user));
    rep = {
      id: "transactions",
      title: "បញ្ជីប្រតិបត្តិការ",
      subtitle: `${f.from ? fmtDate(f.from) : "…"} → ${f.to ? fmtDate(f.to) : "…"}`,
      columns: [
        { key: "tx_date", label: "ថ្ងៃ", type: "date" },
        { key: "doc_no", label: "លេខឯកសារ" },
        { key: "reference", label: "លេខវិក្កយបត្រ" },
        { key: "project_name", label: "គម្រោង" },
        { key: "type_label", label: "ប្រភេទ" },
        { key: "category_name", label: "ក្រុម" },
        { key: "party_name", label: "អតិថិជន/អ្នកផ្គត់ផ្គង់" },
        { key: "sender", label: "គណនីអ្នកផ្ញើ" },
        { key: "receiver", label: "គណនីអ្នកទទួល" },
        { key: "currency", label: "រូបិយប័ណ្ណ" },
        { key: "amount", label: "ចំនួន", type: "num" },
        { key: "rate", label: "អត្រា (៛/$)", type: "num" },
        { key: "income", label: "ចំណូល ($)", type: "usd" },
        { key: "expense", label: "ចំណាយ ($)", type: "usd" },
        { key: "description", label: "កំណត់ចំណាំ" },
      ],
      rows: rows.map((r) => ({
        ...r,
        type_label: TYPE_LABEL[r.type],
        income: r.type === "income" ? r.amount_usd : null,
        expense: r.type === "expense" ? r.amount_usd : null,
      })),
      totals: {
        description: "សរុប",
        income: rows.filter((r) => r.type === "income").reduce((a, r) => a + r.amount_usd, 0),
        expense: rows.filter((r) => r.type === "expense").reduce((a, r) => a + r.amount_usd, 0),
      },
    };
  } else {
    if (!can(user, "report.view")) return new NextResponse("Forbidden", { status: 403 });
    try {
      rep = await buildReport(kind, parseReportParams(Object.fromEntries(sp.entries())), user);
    } catch {
      return new NextResponse("Bad request", { status: 400 });
    }
  }
  await audit(user, "export", "report", kind, format);
  const fname = `${kind}-${today()}.${format}`;
  if (format === "csv") {
    return new NextResponse(toCsv(rep), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${fname}"`, "Cache-Control": "no-store" },
    });
  }
  const wb = await toWorkbook(rep, header);
  const buf = await wb.xlsx.writeBuffer();
  void fmtNum;
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fname}"`,
      "Cache-Control": "no-store",
    },
  });
}
