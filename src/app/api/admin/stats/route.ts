import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const [r] = await db.query(
    "SELECT COUNT(*) total, SUM(status='aktif') aktif, SUM(status='menang') menang FROM peserta",
  );
  return NextResponse.json((r as any[])[0]);
}
