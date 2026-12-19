import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { text } = await req.json();
  if (typeof text !== "string")
    return NextResponse.json({ error: "text wajib diisi" }, { status: 400 });
  const rows = text.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean).map((nama, i) => [`MANUAL-${Date.now()}-${i}`, nama]);
  if (!rows.length) return NextResponse.json({ inserted: 0 });
  const c = await db.getConnection();
  try {
    await c.query("INSERT INTO peserta(no_faktur,nama) VALUES ?", [rows]);
    return NextResponse.json({ inserted: rows.length });
  } finally {
    c.release();
  }
}
