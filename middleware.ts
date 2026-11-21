import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/blog/auth";

// Guards the blog admin UI and API. Route handlers re-check the session as well.
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isLogin = pathname === "/blog/admin/login";

  const authed = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);

  let res: NextResponse;
  if (isLogin) {
    res = authed ? NextResponse.redirect(new URL("/blog/admin", req.url)) : NextResponse.next();
  } else if (!authed) {
    if (isApi) res = NextResponse.json({ error: "Not signed in" }, { status: 401 });
    else {
      const url = new URL("/blog/admin/login", req.url);
      url.searchParams.set("next", pathname + search);
      res = NextResponse.redirect(url);
    }
  } else res = NextResponse.next();

  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = {
  matcher: ["/blog/admin", "/blog/admin/:path*", "/api/blog/admin/:path*"],
};
