import { NextResponse, type NextRequest } from "next/server";

// ការពារបឋម៖ គ្មាន cookie => ទៅទំព័រ login (ការផ្ទៀងផ្ទាត់ពិតប្រាកដធ្វើក្នុង Server Components/Actions)
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const has = req.cookies.get("cf_session")?.value;
  if (!has && pathname !== "/login") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|api/|favicon|icon|.*\\..*).*)"] };
