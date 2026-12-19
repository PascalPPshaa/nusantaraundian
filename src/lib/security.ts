import { NextResponse } from "next/server";

const hits = new Map<string, { count: number; at: number }>();

function normalizeOrigin(raw: string): string {
  try {
    const u = new URL(raw);
    return `${u.protocol}//${u.hostname}`.toLowerCase();
  } catch {
    return "";
  }
}

function getExpectedOrigins(req: Request): Set<string> {
  const allowed = new Set<string>();

  const reqOrigin = normalizeOrigin(req.url);
  if (reqOrigin) allowed.add(reqOrigin);

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = req.headers.get("host")?.split(",")[0]?.trim();
  const forwardedProto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  for (const h of [forwardedHost, host]) {
    if (!h) continue;
    const hostname = h.replace(/:\d+$/, "").toLowerCase();
    allowed.add(`https://${hostname}`);
    allowed.add(`http://${hostname}`);
    allowed.add(`${forwardedProto.toLowerCase()}://${hostname}`);
  }

  const envOrigins = [
    process.env.APP_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "",
    process.env.ALLOWED_ORIGINS,
  ];

  for (const raw of envOrigins) {
    if (!raw) continue;
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const normalized = normalizeOrigin(
        trimmed.startsWith("http") ? trimmed : `https://${trimmed}`,
      );
      if (normalized) allowed.add(normalized);
    }
  }

  return allowed;
}

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;

  const normalizedOrigin = normalizeOrigin(origin);
  if (!normalizedOrigin) return false;

  return getExpectedOrigins(req).has(normalizedOrigin);
}

export function guard(req: Request, limit = 30) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const x = hits.get(ip);

  if (!x || now - x.at > 60_000) {
    hits.set(ip, { count: 1, at: now });
    return null;
  }

  if (++x.count > limit) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan" },
      { status: 429 },
    );
  }

  return null;
}
