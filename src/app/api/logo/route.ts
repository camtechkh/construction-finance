import { NextResponse } from "next/server";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const r = await one<{ value: string }>("SELECT value FROM settings WHERE key='company_logo_data'");
  const m = r?.value ? /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(r.value) : null;
  if (!m) return new NextResponse(null, { status: 404 });
  return new NextResponse(Buffer.from(m[2], "base64"), {
    headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
