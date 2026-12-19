import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await params;
  const [r] = await db.query(
    "DELETE FROM peserta WHERE id=? AND status<>'menang'",
    [id],
  );
  return NextResponse.json(r);
}
