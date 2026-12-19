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

//   const { peserta_id, hadiah_id } = await req.json();
//   const c = await db.getConnection();

//   try {
//     await c.beginTransaction();

//     const [p] = await c.query<any[]>(
//       "SELECT nama FROM peserta WHERE id=? AND status='aktif' FOR UPDATE",
//       [peserta_id],
//     );
//     if (!p[0]) throw new Error("Peserta tidak aktif");

//     let [h] = hadiah_id
//       ? await c.query<any[]>("SELECT * FROM hadiah WHERE id=? FOR UPDATE", [
//           hadiah_id,
//         ])
//       : await c.query<any[]>(
//           "SELECT * FROM hadiah ORDER BY urutan_undi ASC, id ASC LIMIT 1 FOR UPDATE",
//         );

//     if (!h[0]) {
//       const [fallback] = await c.query<any[]>(
//         "SELECT * FROM hadiah ORDER BY id ASC LIMIT 1 FOR UPDATE",
//       );
//       h = fallback;
//     }

//     if (!h[0]) {
//       const [ins] = await c.query<ResultSetHeader>(
//         "INSERT INTO hadiah(nama_hadiah,jumlah_kuota,urutan_undi,foto_url) VALUES(?,?,?,?)",
//         ["Honda CBR250RR", 10, 1, "/cbr250rr.jpg"],
//       );
//       const [created] = await c.query<any[]>(
//         "SELECT * FROM hadiah WHERE id=? FOR UPDATE",
//         [ins.insertId],
//       );
//       h = created;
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
//     });

//     return NextResponse.json({ ok: true });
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

import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { guard } from "@/lib/security";

async function safeAudit(
  admin: string | null,
  action: string,
  targetId: string,
  meta: Record<string, unknown>,
) {
  if (!admin) return;
  try {
    await audit(admin, action, targetId, meta);
  } catch (err) {
    console.warn("Audit log skipped:", err);
  }
}

export async function GET() {
  const [rows] = await db.query(
    "SELECT id,peserta_id,nama_peserta,nama_hadiah,tanggal_undi FROM pemenang ORDER BY tanggal_undi DESC, id DESC",
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const g = guard(req);
  if (g) return g;
  const admin = await currentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const peserta_id = Number(body?.peserta_id);
  const hadiah_id = body?.hadiah_id ? Number(body.hadiah_id) : null;
  const requestedPrizeName =
    typeof body?.nama_hadiah === "string" ? body.nama_hadiah.trim() : "";

  const c = await db.getConnection();

  try {
    await c.beginTransaction();

    const [p] = await c.query<any[]>(
      "SELECT nama FROM peserta WHERE id=? AND status='aktif' FOR UPDATE",
      [peserta_id],
    );
    if (!p[0]) throw new Error("Peserta tidak aktif");

    let h: any[] = [];

    if (requestedPrizeName) {
      const [byName] = await c.query<any[]>(
        "SELECT * FROM hadiah WHERE LOWER(nama_hadiah)=LOWER(?) ORDER BY id ASC LIMIT 1 FOR UPDATE",
        [requestedPrizeName],
      );
      h = byName;

      if (!h[0]) {
        const fotoUrl = requestedPrizeName.toLowerCase().includes("icone")
          ? "/icone-matte-black.jpg"
          : "/cbr250rr.jpg";
        const [ins] = await c.query<ResultSetHeader>(
          "INSERT INTO hadiah(nama_hadiah,jumlah_kuota,urutan_undi,foto_url) VALUES(?,?,?,?)",
          [requestedPrizeName, 100, 1, fotoUrl],
        );
        const [created] = await c.query<any[]>(
          "SELECT * FROM hadiah WHERE id=? FOR UPDATE",
          [ins.insertId],
        );
        h = created;
      }
    } else if (hadiah_id) {
      const [byId] = await c.query<any[]>(
        "SELECT * FROM hadiah WHERE id=? FOR UPDATE",
        [hadiah_id],
      );
      h = byId;
    } else {
      const [first] = await c.query<any[]>(
        "SELECT * FROM hadiah ORDER BY urutan_undi ASC, id ASC LIMIT 1 FOR UPDATE",
      );
      h = first;
    }

    if (!h[0]) throw new Error("Hadiah tidak ditemukan");

    const [used] = await c.query<any[]>(
      "SELECT COUNT(*) n FROM pemenang WHERE hadiah_id=?",
      [h[0].id],
    );
    if (Number(used[0].n) >= h[0].jumlah_kuota) {
      throw new Error("Kuota hadiah habis");
    }

    await c.query(
      "INSERT INTO pemenang(peserta_id,hadiah_id,nama_peserta,nama_hadiah) VALUES(?,?,?,?)",
      [peserta_id, h[0].id, p[0].nama, h[0].nama_hadiah],
    );

    await c.query("UPDATE peserta SET status='menang' WHERE id=?", [
      peserta_id,
    ]);

    await c.commit();
    await safeAudit(admin, "simpan_pemenang", String(peserta_id), {
      hadiah_id: h[0].id,
      nama_hadiah: h[0].nama_hadiah,
    });

    return NextResponse.json({ ok: true, nama_hadiah: h[0].nama_hadiah });
  } catch (e) {
    await c.rollback();
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal" },
      { status: 400 },
    );
  } finally {
    c.release();
  }
}

export async function DELETE(req: Request) {
  const g = guard(req);
  if (g) return g;
  const admin = await currentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    await c.query("DELETE FROM pemenang");
    await c.query("UPDATE peserta SET status='aktif' WHERE status='menang'");
    await c.commit();

    await safeAudit(admin, "hapus_riwayat_pemenang", "all", {});
    return NextResponse.json({ ok: true });
  } catch (e) {
    await c.rollback();
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal hapus riwayat" },
      { status: 400 },
    );
  } finally {
    c.release();
  }
}
