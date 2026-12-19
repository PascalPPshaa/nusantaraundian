import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params,
    b = await req.json();
  await db.query(
    "UPDATE hadiah SET nama_hadiah=?,jumlah_kuota=?,urutan_undi=?,foto_url=? WHERE id=?",
    [b.nama_hadiah, b.jumlah_kuota, b.urutan_undi, b.foto_url || null, id],
  );
  return NextResponse.json({ ok: true });
}
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  await db.query("DELETE FROM hadiah WHERE id=?", [id]);
  return NextResponse.json({ ok: true });
}
