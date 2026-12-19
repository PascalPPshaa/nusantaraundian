import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
export async function GET() {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [rows] = await db.query<any[]>(
    "SELECT id,nama,kode_kupon,status,created_at FROM peserta ORDER BY nama",
  );
  const safe = (v: string) => {
    const s = String(v ?? "");
    return /^[=+\-@]/.test(s) ? `'${s}` : s;
  };
  const csv = [
    "id,nama,kode_kupon,status,created_at",
    ...rows.map((r) =>
      [r.id, r.nama, r.kode_kupon, r.status, r.created_at]
        .map((s) => `"${safe(String(s ?? "")).replaceAll('"', '""')}"`)
        .join(","),
    ),
  ].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="peserta.csv"',
    },
  });
}
