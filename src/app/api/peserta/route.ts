import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = u.searchParams.get("q") || "";
  const all = u.searchParams.get("all") === "1";
  const page = Math.max(1, Number(u.searchParams.get("page") || 1));
  const rawLimit = Number(u.searchParams.get("limit") || 50);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(10000, Math.max(1, rawLimit))
    : 50;

  const whereSql = "WHERE nama LIKE ? OR no_faktur LIKE ?";
  const params = [`%${q}%`, `%${q}%`];

  const [[countRow]] = (await db.query(
    `SELECT COUNT(*) AS total FROM peserta ${whereSql}`,
    params,
  )) as unknown as [[{ total: number }]];
  const total = Number(countRow?.total || 0);

  if (all) {
    const [rows] = await db.query(
      `SELECT * FROM peserta ${whereSql} ORDER BY nama`,
      params,
    );
    return NextResponse.json(rows, {
      headers: { "X-Total-Count": String(total) },
    });
  }

  const offset = (page - 1) * limit;
  const [rows] = await db.query(
    `SELECT * FROM peserta ${whereSql} ORDER BY nama LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

  return NextResponse.json(rows, {
    headers: { "X-Total-Count": String(total) },
  });
}

export async function POST(req: Request) {
  const { nama, no_faktur, kode_kupon } = await req.json();
  if (typeof nama !== "string" || !nama.trim()) {
    return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });
  }
  const [r] = await db.query(
    "INSERT INTO peserta(no_faktur,nama,kode_kupon) VALUES(?,?,?)",
    [
      String(no_faktur || `MANUAL-${Date.now()}`).trim(),
      nama.trim(),
      kode_kupon || null,
    ],
  );
  return NextResponse.json(r, { status: 201 });
}
