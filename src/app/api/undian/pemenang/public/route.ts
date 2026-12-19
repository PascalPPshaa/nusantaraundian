import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guard } from "@/lib/security";

export const dynamic = "force-dynamic";

function mapPrizeKeyToLabel(key: unknown): string {
  return key === "icon-matte-black"
    ? "Icone Matte Black"
    : "Honda CBR250RR";
}

export async function POST(req: Request) {
  const g = guard(req, 20);
  if (g) return g;

  const body = await req.json().catch(() => ({}));
  const pesertaId = Number(body?.peserta_id);

  if (!Number.isInteger(pesertaId) || pesertaId <= 0) {
    return NextResponse.json(
      { error: "peserta_id tidak valid" },
      { status: 400 },
    );
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Kunci baris peserta agar tidak terjadi race condition
    const [pesertaRows] = await conn.query<any[]>(
      `SELECT id, nama, status
       FROM peserta
       WHERE id = ?
       FOR UPDATE`,
      [pesertaId],
    );

    const peserta = pesertaRows?.[0];
    if (!peserta) {
      await conn.rollback();
      return NextResponse.json(
        { error: "Peserta tidak ditemukan" },
        { status: 404 },
      );
    }

    if (String(peserta.status || "").toUpperCase() === "MENANG") {
      await conn.rollback();
      return NextResponse.json(
        { error: "Peserta sudah tercatat sebagai pemenang" },
        { status: 409 },
      );
    }

    // 2. Cegah duplikasi di tabel pemenang
    const [existingWinner] = await conn.query<any[]>(
      `SELECT id FROM pemenang WHERE peserta_id = ? LIMIT 1`,
      [pesertaId],
    );
    if (existingWinner?.length) {
      await conn.rollback();
      return NextResponse.json(
        { error: "Pemenang sudah tersimpan di riwayat juara" },
        { status: 409 },
      );
    }

    // 3. Ambil hadiah aktif dari pengaturan_undian di server
    const [cfgRows] = await conn.query<any[]>(
      `SELECT grand_prize_key
       FROM pengaturan_undian
       WHERE id = 1
       LIMIT 1`,
    );
    const namaHadiah = mapPrizeKeyToLabel(cfgRows?.[0]?.grand_prize_key);

    // 4. Simpan ke riwayat juara & update status peserta
    await conn.query(
      `INSERT INTO pemenang (peserta_id, nama_peserta, nama_hadiah, tanggal_undi)
       VALUES (?, ?, ?, NOW())`,
      [peserta.id, peserta.nama, namaHadiah],
    );

    await conn.query(
      `UPDATE peserta
       SET status = 'MENANG'
       WHERE id = ?`,
      [peserta.id],
    );

    await conn.commit();

    return NextResponse.json(
      {
        ok: true,
        peserta_id: peserta.id,
        nama_peserta: peserta.nama,
        nama_hadiah: namaHadiah,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (err: any) {
    await conn.rollback().catch(() => {});
    console.error("POST /api/undian/pemenang/public error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal menyimpan pemenang ke database" },
      { status: 500 },
    );
  } finally {
    conn.release();
  }
}
