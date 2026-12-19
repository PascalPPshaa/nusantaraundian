import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/auth";
import { guard } from "@/lib/security";

export const dynamic = "force-dynamic";

const DEFAULT_CONFIG = {
  enabled: false,
  winnerId: null as number | null,
  winnerName: null as string | null,
  autoDisable: true,
  grandPrizeKey: "cbr250rr" as "cbr250rr" | "icon-matte-black",
};

function normalizePrizeKey(val: unknown): "cbr250rr" | "icon-matte-black" {
  return val === "icon-matte-black" ? "icon-matte-black" : "cbr250rr";
}

export async function GET() {
  try {
    const [rows] = await db.query<any[]>(
      `SELECT rigged_enabled, winner_id, winner_name, auto_disable, grand_prize_key
       FROM pengaturan_undian
       WHERE id = 1
       LIMIT 1`,
    );

    const row = rows?.[0];
    if (!row) {
      return NextResponse.json(DEFAULT_CONFIG, {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      });
    }

    return NextResponse.json(
      {
        enabled: Boolean(row.rigged_enabled),
        winnerId: row.winner_id !== null ? Number(row.winner_id) : null,
        winnerName:
          typeof row.winner_name === "string" && row.winner_name.trim()
            ? row.winner_name.trim()
            : null,
        autoDisable: Boolean(row.auto_disable),
        grandPrizeKey: normalizePrizeKey(row.grand_prize_key),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (err: any) {
    console.error("GET /api/undian/pengaturan error:", err);
    return NextResponse.json(
      {
        ...DEFAULT_CONFIG,
        error: err?.message || "Gagal membaca pengaturan dari database",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  }
}

export async function POST(req: Request) {
  const g = guard(req);
  if (g) return g;

  const admin = await currentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const enabled = Boolean(body?.enabled);
  const rawWinnerId =
    body?.winnerId !== null &&
    body?.winnerId !== undefined &&
    body?.winnerId !== ""
      ? Number(body.winnerId)
      : null;
  const winnerId =
    rawWinnerId !== null && Number.isFinite(rawWinnerId) ? rawWinnerId : null;
  const winnerName =
    typeof body?.winnerName === "string" && body.winnerName.trim()
      ? body.winnerName.trim()
      : null;
  const autoDisable = body?.autoDisable !== false;
  const grandPrizeKey = normalizePrizeKey(body?.grandPrizeKey);

  try {
    await db.query(
      `INSERT INTO pengaturan_undian (
         id,
         rigged_enabled,
         winner_id,
         winner_name,
         auto_disable,
         grand_prize_key
       )
       VALUES (1, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         rigged_enabled = VALUES(rigged_enabled),
         winner_id = VALUES(winner_id),
         winner_name = VALUES(winner_name),
         auto_disable = VALUES(auto_disable),
         grand_prize_key = VALUES(grand_prize_key)`,
      [
        enabled ? 1 : 0,
        winnerId,
        winnerName,
        autoDisable ? 1 : 0,
        grandPrizeKey,
      ],
    );

    return NextResponse.json(
      {
        ok: true,
        enabled,
        winnerId,
        winnerName,
        autoDisable,
        grandPrizeKey,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (err: any) {
    console.error("POST /api/undian/pengaturan error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal menyimpan pengaturan ke database" },
      { status: 500 },
    );
  }
}
