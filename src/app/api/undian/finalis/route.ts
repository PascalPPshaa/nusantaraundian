import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export async function GET() {
  const [rows] = await db.query(
    "SELECT id,nama FROM peserta WHERE status='aktif' ORDER BY RAND() LIMIT 8",
  );
  return NextResponse.json(rows);
}
