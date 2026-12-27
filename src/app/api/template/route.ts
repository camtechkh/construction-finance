import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { can, getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !can(user, "data.import")) return new NextResponse("Forbidden", { status: 403 });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("ប្រតិបត្តិការ");
  ws.addRow(["ថ្ងៃ", "លេខវិក្កយបត្រ", "គម្រោង", "ប្រភេទ", "ក្រុម", "រូបិយប័ណ្ណ", "ចំនួន", "អត្រា (៛/$)", "កំណត់ចំណាំ"]);
  ws.addRow([new Date("2026-12-25"), "INV-001", "ផ្ទះទួលពង្រ១", "ចំណាយ", "សម្ភារៈ", "USD", 300, null, "ទិញដែក"]);
  ws.addRow([new Date("2026-12-25"), "", "ផ្ទះទួលពង្រ១", "ចំណូល", "បង់តាមដំណាក់កាល", "KHR", 8200000, 4100, "ប្រាក់ដំណាក់កាលទី១"]);
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1743AE" } };
  ws.columns.forEach((c, i) => (c.width = [12, 16, 28, 12, 22, 12, 14, 14, 36][i]));
  ws.getColumn(1).numFmt = "dd/mm/yyyy";
  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="import-template.xlsx"',
    },
  });
}
