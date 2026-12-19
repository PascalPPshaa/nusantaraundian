import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") || "";
  const [rows] = await db.query<any[]>("SELECT COUNT(*) AS total FROM peserta WHERE nama LIKE ? OR no_faktur LIKE ?", [`%${q}%`, `%${q}%`]);
  return NextResponse.json({ total: Number(rows[0]?.total || 0) });
}