import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl } from "@/lib/server/session";

/**
 * Super Admin (platform) proxy: /api/platform/* → Go API /v1/platform/*.
 * The platform token lives in its own httpOnly cookie, apart from the
 * business session, and never reaches the browser's JavaScript.
 */
const COOKIE = "yorsys_pt";
const secure = process.env.NODE_ENV === "production";

async function forward(request: NextRequest, path: string[]) {
  const joined = path.join("/");
  if (joined === "auth/logout") {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: 0 });
    return res;
  }
  const target = `${apiBaseUrl()}/v1/platform/${path.map(encodeURIComponent).join("/")}${request.nextUrl.search}`;
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  const headers = new Headers({ Accept: "application/json" });
  const ct = request.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);
  const token = request.cookies.get(COOKIE)?.value;
  if (token && joined !== "auth/login") headers.set("Authorization", `Bearer ${token}`);
  let upstream: Response;
  try {
    upstream = await fetch(target, { method: request.method, headers, body, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "Cannot reach the Yorsys server." }, { status: 502 });
  }
  const text = await upstream.text();
  if (joined === "auth/login" && upstream.ok) {
    const data = JSON.parse(text) as { access_token: string; expires_in: number; admin: unknown };
    const res = NextResponse.json({ admin: data.admin });
    res.cookies.set(COOKIE, data.access_token, { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: Math.max(60, data.expires_in - 60) });
    return res;
  }
  return new NextResponse(text, { status: upstream.status, headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" } });
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path);
}
export async function POST(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path);
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path);
}
