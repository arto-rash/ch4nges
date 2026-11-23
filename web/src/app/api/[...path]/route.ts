import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/lib/config";

// The browser only ever talks to this route. The Sanctum token stays in an
// httpOnly cookie, so page scripts can never read it, and Laravel stays private.
// JSON is parsed so a new token can be moved into the cookie; images, CSV and
// other files stream straight through.
const API = process.env.API_URL ?? "http://127.0.0.1:8042";
const WEEKS_2 = 60 * 60 * 24 * 14;

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) headers["X-Forwarded-For"] = forwarded;

  let upstream: Response;
  try {
    upstream = await fetch(`${API}/api/${path}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "DELETE" ? undefined : await request.text(),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ message: "api_unreachable" }, { status: 502 });
  }

  const type = upstream.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    const passthrough = new Headers();
    for (const h of ["content-type", "content-disposition", "cache-control", "content-length"]) {
      const v = upstream.headers.get(h);
      if (v) passthrough.set(h, v);
    }
    return new NextResponse(upstream.body, { status: upstream.status, headers: passthrough });
  }

  const payload = await upstream.json().catch(() => ({}));
  if (upstream.ok && typeof payload.token === "string") {
    const { token: issued, ...rest } = payload;
    const response = NextResponse.json(rest, { status: upstream.status });
    response.cookies.set(TOKEN_COOKIE, issued, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https",
      path: "/",
      maxAge: WEEKS_2,
    });
    return response;
  }

  const disposition = upstream.headers.get("content-disposition");
  const response = NextResponse.json(payload, { status: upstream.status, headers: disposition ? { "content-disposition": disposition } : undefined });
  if (path === "auth/logout" || upstream.status === 401) response.cookies.delete(TOKEN_COOKIE);
  return response;
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
