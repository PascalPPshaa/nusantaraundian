import { NextResponse } from "next/server";
const hits = new Map<string, { count: number; at: number }>();
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return !origin || origin === new URL(req.url).origin;
}
export function guard(req: Request, limit = 30) {
  if (!sameOrigin(req))
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown",
    now = Date.now(),
    x = hits.get(ip);
  if (!x || now - x.at > 60_000) {
    hits.set(ip, { count: 1, at: now });
    return null;
  }
  if (++x.count > limit)
    return NextResponse.json(
      { error: "Terlalu banyak permintaan" },
      { status: 429 },
    );
  return null;
}
