"use client";

import { useEffect, useState } from "react";

type P = { id: number; nama: string; no_faktur?: string };
type W = {
  id: number;
  nama_peserta: string;
  nama_hadiah: string;
  tanggal_undi?: string;
};

interface Props {
  refreshKey?: number;
}

const PAGE_SIZE = 50;

export default function PublicLists({ refreshKey = 0 }: Props) {
  const [p, setP] = useState<P[]>([]);
  const [w, setW] = useState<W[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localRefresh, setLocalRefresh] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch(`/api/peserta?q=${encodeURIComponent(q)}&page=${page}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (!alive) return;
        const rows = Array.isArray(d) ? d : [];
        setP(rows);
        setHasNext(rows.length === PAGE_SIZE);
      })
      .catch(() => {
        if (alive) {
          setP([]);
          setHasNext(false);
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [q, page, refreshKey, localRefresh]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "nss_winners_updated_at") {
        setLocalRefresh((k) => k + 1);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    fetch("/api/undian/pemenang", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setW(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [refreshKey, localRefresh]);

  return (
    <>
      <div className="surface p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-red-500" />
            <h2 className="text-sm font-black tracking-wider text-white uppercase">
              Daftar Peserta (A-Z)
            </h2>
          </div>
          <span className="tabular text-xs text-zinc-400">
            {p.length}/{PAGE_SIZE}
          </span>
        </div>

        <input
          className="mb-3 w-full rounded-xl border border-white/10 bg-[#0f0f12] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-red-500/70"
          placeholder="Cari nama peserta..."
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />

        <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
          {p.map((x, i) => (
            <div
              key={x.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#18181d] px-3 py-2 text-xs text-zinc-100"
            >
              <span className="truncate font-semibold uppercase">{x.nama}</span>
              <span className="tabular shrink-0 font-mono text-zinc-400">
                #{(page - 1) * PAGE_SIZE + i + 1}
              </span>
            </div>
          ))}
          {!loading && p.length === 0 && (
            <p className="py-8 text-center text-xs text-zinc-500">
              Tidak ada peserta ditemukan.
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-400">
          <span className="tabular">
            {loading ? "Memuat..." : `Hal ${page} · ${p.length} data`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="rounded-lg border border-white/10 bg-[#1c1c21] px-3 py-1.5 text-zinc-200 disabled:opacity-35"
              disabled={loading || page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Prev
            </button>
            <button
              type="button"
              className="rounded-lg border border-white/10 bg-[#1c1c21] px-3 py-1.5 text-zinc-200 disabled:opacity-35"
              disabled={loading || !hasNext}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <div className="surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-amber-400" />
          <h2 className="text-sm font-black tracking-wider text-white uppercase">
            Riwayat Juara
          </h2>
        </div>

        {w.length ? (
          <div className="space-y-2">
            {w.map((x) => (
              <div
                key={x.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#18181d] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-amber-400 uppercase">
                    🏆 {x.nama_peserta}
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    {x.nama_hadiah}
                  </p>
                </div>
                <span className="tabular shrink-0 font-mono text-xs text-zinc-400">
                  {x.tanggal_undi
                    ? new Date(x.tanggal_undi)
                        .toLocaleTimeString("id-ID", { hour12: false })
                        .replaceAll(":", ".")
                    : "--.--.--"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-5 text-center text-xs text-zinc-500">
            Belum ada pemenang.
          </p>
        )}
      </div>
    </>
  );
}
