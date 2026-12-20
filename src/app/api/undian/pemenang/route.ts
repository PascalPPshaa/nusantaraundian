// import { NextResponse } from "next/server";
// import type { ResultSetHeader } from "mysql2/promise";
// import { db } from "@/lib/db";
// import { currentAdmin } from "@/lib/auth";
// import { audit } from "@/lib/audit";
// import { guard } from "@/lib/security";

// async function safeAudit(
//   admin: string | null,
//   action: string,
//   targetId: string,
//   meta: Record<string, unknown>,
// ) {
//   if (!admin) return;
//   try {
//     await audit(admin, action, targetId, meta);
//   } catch (err) {
//     console.warn("Audit log skipped:", err);
//   }
// }

// export async function GET() {
//   const [rows] = await db.query(
//     "SELECT id,peserta_id,nama_peserta,nama_hadiah,tanggal_undi FROM pemenang ORDER BY tanggal_undi DESC, id DESC",
//   );
//   return NextResponse.json(rows);
// }

// export async function POST(req: Request) {
//   const g = guard(req);
//   if (g) return g;
//   const admin = await currentAdmin();
//   if (!admin) {
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }

//   const body = await req.json();
//   const peserta_id = Number(body?.peserta_id);
//   const hadiah_id = body?.hadiah_id ? Number(body.hadiah_id) : null;
//   const requestedPrizeName =
//     typeof body?.nama_hadiah === "string" ? body.nama_hadiah.trim() : "";

//   const c = await db.getConnection();

//   try {
//     await c.beginTransaction();

//     const [p] = await c.query<any[]>(
//       "SELECT nama FROM peserta WHERE id=? AND status='aktif' FOR UPDATE",
//       [peserta_id],
//     );
//     if (!p[0]) throw new Error("Peserta tidak aktif");

//     let h: any[] = [];

//     if (requestedPrizeName) {
//       const [byName] = await c.query<any[]>(
//         "SELECT * FROM hadiah WHERE LOWER(nama_hadiah)=LOWER(?) ORDER BY id ASC LIMIT 1 FOR UPDATE",
//         [requestedPrizeName],
//       );
//       h = byName;

//       if (!h[0]) {
//         const fotoUrl = requestedPrizeName.toLowerCase().includes("icone")
//           ? "/icone-matte-black.jpg"
//           : "/cbr250rr.jpg";
//         const [ins] = await c.query<ResultSetHeader>(
//           "INSERT INTO hadiah(nama_hadiah,jumlah_kuota,urutan_undi,foto_url) VALUES(?,?,?,?)",
//           [requestedPrizeName, 100, 1, fotoUrl],
//         );
//         const [created] = await c.query<any[]>(
//           "SELECT * FROM hadiah WHERE id=? FOR UPDATE",
//           [ins.insertId],
//         );
//         h = created;
//       }
//     } else if (hadiah_id) {
//       const [byId] = await c.query<any[]>(
//         "SELECT * FROM hadiah WHERE id=? FOR UPDATE",
//         [hadiah_id],
//       );
//       h = byId;
//     } else {
//       const [first] = await c.query<any[]>(
//         "SELECT * FROM hadiah ORDER BY urutan_undi ASC, id ASC LIMIT 1 FOR UPDATE",
//       );
//       h = first;
//     }

//     if (!h[0]) throw new Error("Hadiah tidak ditemukan");

//     const [used] = await c.query<any[]>(
//       "SELECT COUNT(*) n FROM pemenang WHERE hadiah_id=?",
//       [h[0].id],
//     );
//     if (Number(used[0].n) >= h[0].jumlah_kuota) {
//       throw new Error("Kuota hadiah habis");
//     }

//     await c.query(
//       "INSERT INTO pemenang(peserta_id,hadiah_id,nama_peserta,nama_hadiah) VALUES(?,?,?,?)",
//       [peserta_id, h[0].id, p[0].nama, h[0].nama_hadiah],
//     );

//     await c.query("UPDATE peserta SET status='menang' WHERE id=?", [
//       peserta_id,
//     ]);

//     await c.commit();
//     await safeAudit(admin, "simpan_pemenang", String(peserta_id), {
//       hadiah_id: h[0].id,
//       nama_hadiah: h[0].nama_hadiah,
//     });

//     return NextResponse.json({ ok: true, nama_hadiah: h[0].nama_hadiah });
//   } catch (e) {
//     await c.rollback();
//     return NextResponse.json(
//       { error: e instanceof Error ? e.message : "Gagal" },
//       { status: 400 },
//     );
//   } finally {
//     c.release();
//   }
// }

// export async function DELETE(req: Request) {
//   const g = guard(req);
//   if (g) return g;
//   const admin = await currentAdmin();
//   if (!admin) {
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }

//   const c = await db.getConnection();
//   try {
//     await c.beginTransaction();
//     await c.query("DELETE FROM pemenang");
//     await c.query("UPDATE peserta SET status='aktif' WHERE status='menang'");
//     await c.commit();

//     await safeAudit(admin, "hapus_riwayat_pemenang", "all", {});
//     return NextResponse.json({ ok: true });
//   } catch (e) {
//     await c.rollback();
//     return NextResponse.json(
//       { error: e instanceof Error ? e.message : "Gagal hapus riwayat" },
//       { status: 400 },
//     );
//   } finally {
//     c.release();
//   }
// }

// import { NextResponse } from "next/server";
// import { db } from "@/lib/db";
// import { guard } from "@/lib/security";

// export const dynamic = "force-dynamic";

// function mapPrizeKeyToLabel(key: unknown): string {
//   return key === "icon-matte-black"
//     ? "Icone Matte Black"
//     : "Honda CBR250RR";
// }

// export async function POST(req: Request) {
//   const g = guard(req, 20);
//   if (g) return g;

//   const body = await req.json().catch(() => ({}));
//   const pesertaId = Number(body?.peserta_id);

//   if (!Number.isInteger(pesertaId) || pesertaId <= 0) {
//     return NextResponse.json(
//       { error: "peserta_id tidak valid" },
//       { status: 400 },
//     );
//   }

//   const conn = await db.getConnection();
//   try {
//     await conn.beginTransaction();

//     // 1. Pastikan peserta ada & kunci barisnya agar tidak race condition
//     const [pesertaRows] = await conn.query<any[]>(
//       `SELECT id, nama, status
//        FROM peserta
//        WHERE id = ?
//        FOR UPDATE`,
//       [pesertaId],
//     );

//     const peserta = pesertaRows?.[0];
//     if (!peserta) {
//       await conn.rollback();
//       return NextResponse.json(
//         { error: "Peserta tidak ditemukan" },
//         { status: 404 },
//       );
//     }

//     if (String(peserta.status || "").toUpperCase() === "MENANG") {
//       await conn.rollback();
//       return NextResponse.json(
//         { error: "Peserta sudah tercatat sebagai pemenang" },
//         { status: 409 },
//       );
//     }

//     // 2. Cegah duplikasi di tabel pemenang
//     const [existingWinner] = await conn.query<any[]>(
//       `SELECT id FROM pemenang WHERE peserta_id = ? LIMIT 1`,
//       [pesertaId],
//     );
//     if (existingWinner?.length) {
//       await conn.rollback();
//       return NextResponse.json(
//         { error: "Pemenang sudah tersimpan di riwayat juara" },
//         { status: 409 },
//       );
//     }

//     // 3. Ambil hadiah aktif dari pengaturan_undian di server
//     const [cfgRows] = await conn.query<any[]>(
//       `SELECT grand_prize_key
//        FROM pengaturan_undian
//        WHERE id = 1
//        LIMIT 1`,
//     );
//     const namaHadiah = mapPrizeKeyToLabel(cfgRows?.[0]?.grand_prize_key);

//     // 4. Simpan ke riwayat juara & update status peserta
//     await conn.query(
//       `INSERT INTO pemenang (peserta_id, nama_peserta, nama_hadiah, tanggal_undi)
//        VALUES (?, ?, ?, NOW())`,
//       [peserta.id, peserta.nama, namaHadiah],
//     );

//     await conn.query(
//       `UPDATE peserta
//        SET status = 'MENANG'
//        WHERE id = ?`,
//       [peserta.id],
//     );

//     await conn.commit();

//     return NextResponse.json(
//       {
//         ok: true,
//         peserta_id: peserta.id,
//         nama_peserta: peserta.nama,
//         nama_hadiah: namaHadiah,
//       },
//       {
//         headers: {
//           "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
//         },
//       },
//     );
//   } catch (err: any) {
//     await conn.rollback().catch(() => {});
//     console.error("POST /api/undian/pemenang/public error:", err);
//     return NextResponse.json(
//       { error: err?.message || "Gagal menyimpan pemenang ke database" },
//       { status: 500 },
//     );
//   } finally {
//     conn.release();
//   }
// }

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/auth";
import { guard } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [rows] = await db.query<any[]>(
      `SELECT id, peserta_id, nama_peserta, nama_hadiah, tanggal_undi
       FROM pemenang
       ORDER BY id DESC
       LIMIT 50`,
    );

    return NextResponse.json(rows ?? [], {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (err: any) {
    console.error("GET /api/undian/pemenang error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal memuat riwayat juara" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const g = guard(req, 20);
  if (g) return g;

  const admin = await currentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const pesertaId = Number(body?.peserta_id);
  const namaHadiahInput =
    typeof body?.nama_hadiah === "string" ? body.nama_hadiah.trim() : "";

  if (!Number.isInteger(pesertaId) || pesertaId <= 0) {
    return NextResponse.json(
      { error: "peserta_id tidak valid" },
      { status: 400 },
    );
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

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

    let namaHadiah = namaHadiahInput;
    if (!namaHadiah) {
      const [cfgRows] = await conn.query<any[]>(
        `SELECT grand_prize_key FROM pengaturan_undian WHERE id = 1 LIMIT 1`,
      );
      namaHadiah =
        cfgRows?.[0]?.grand_prize_key === "icon-matte-black"
          ? "Icone Matte Black"
          : "Honda CBR250RR";
    }

    await conn.query(
      `INSERT INTO pemenang (peserta_id, nama_peserta, nama_hadiah, tanggal_undi)
       VALUES (?, ?, ?, NOW())`,
      [peserta.id, peserta.nama, namaHadiah],
    );

    await conn.query(
      `UPDATE peserta SET status = 'MENANG' WHERE id = ?`,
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
    console.error("POST /api/undian/pemenang error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal menyimpan pemenang ke database" },
      { status: 500 },
    );
  } finally {
    conn.release();
  }
}

export async function DELETE(req: Request) {
  const g = guard(req, 20);
  if (g) return g;

  const admin = await currentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Kembalikan status peserta yang sempat MENANG menjadi aktif/belum menang
    await conn.query(
      `UPDATE peserta p
       INNER JOIN pemenang w ON w.peserta_id = p.id
       SET p.status = 'AKTIF'`,
    );

    await conn.query(`DELETE FROM pemenang`);

    await conn.commit();

    return NextResponse.json(
      { ok: true },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (err: any) {
    await conn.rollback().catch(() => {});
    console.error("DELETE /api/undian/pemenang error:", err);
    return NextResponse.json(
      { error: err?.message || "Gagal menghapus riwayat juara" },
      { status: 500 },
    );
  } finally {
    conn.release();
  }
}

