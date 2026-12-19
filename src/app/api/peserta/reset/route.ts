import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { guard } from "@/lib/security";
export async function POST(req: Request) {
  const g = guard(req, 5);
  if (g) return g;
  const admin = await currentAdmin();
  if (!admin)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (b.confirm !== "RESET-AKTIF")
    return NextResponse.json(
      { error: "Konfirmasi tidak valid" },
      { status: 400 },
    );
  const [r] = await db.query("DELETE FROM peserta WHERE status='aktif'");
  await audit(admin, "reset_peserta", undefined, {
    affected: (r as any).affectedRows,
  });
  return NextResponse.json({ ok: true });
}
