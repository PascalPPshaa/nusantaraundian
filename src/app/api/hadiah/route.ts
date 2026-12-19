import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
export async function GET() {
  const [r] = await db.query("SELECT * FROM hadiah ORDER BY urutan_undi,id");
  return NextResponse.json(r);
}
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const b = await req.json();
  if (typeof b.nama_hadiah !== "string" || !b.nama_hadiah.trim())
    return NextResponse.json(
      { error: "Nama hadiah wajib diisi" },
      { status: 400 },
    );
  const [r] = await db.query(
    "INSERT INTO hadiah(nama_hadiah,jumlah_kuota,urutan_undi,foto_url) VALUES(?,?,?,?)",
    [
      b.nama_hadiah.trim(),
      Math.max(1, Number(b.jumlah_kuota || 1)),
      Math.max(1, Number(b.urutan_undi || 1)),
      b.foto_url || null,
    ],
  );
  return NextResponse.json(r, { status: 201 });
}
