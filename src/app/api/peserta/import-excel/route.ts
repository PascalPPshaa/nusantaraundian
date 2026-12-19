import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/requireAdmin";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 10_000;

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const file = (await req.formData()).get("file");
  if (!(file instanceof File))
    return NextResponse.json({ error: "File Excel wajib dipilih" }, { status: 400 });
  if (file.size > MAX_BYTES)
    return NextResponse.json({ error: "Ukuran file maksimal 5 MB" }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const workbook = XLSX.read(bytes, { type: "array", cellDates: false });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) return NextResponse.json({ error: "Sheet Excel kosong" }, { status: 400 });
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const values = rows.map((row) => {
    const faktur = String(row.no_faktur ?? row["No Faktur"] ?? row["no faktur"] ?? row.faktur ?? Object.values(row)[0] ?? "").trim();
    const nama = String(row.nama ?? row["Nama Peserta"] ?? row["nama peserta"] ?? row.name ?? Object.values(row)[1] ?? "").trim();
    return [faktur, nama];
  }).filter(([faktur, nama]) => faktur && nama);
  const unique = [...new Map(values.map(([faktur, nama]) => [faktur, [faktur, nama]])).values()];
  if (unique.length > MAX_ROWS) return NextResponse.json({ error: "Maksimal 10.000 peserta per file" }, { status: 413 });
  if (!unique.length) return NextResponse.json({ error: "Kolom No Faktur dan Nama Peserta wajib diisi" }, { status: 400 });
  const c = await db.getConnection();
  try { await c.query("INSERT INTO peserta(no_faktur,nama) VALUES ? ON DUPLICATE KEY UPDATE nama=VALUES(nama)", [unique]); return NextResponse.json({ inserted: unique.length }); }
  finally { c.release(); }
}