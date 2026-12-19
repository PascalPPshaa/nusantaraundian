"use client";

import { useEffect, useState } from "react";
import {
  GRAND_PRIZE_EVENT,
  GRAND_PRIZE_OPTIONS,
  GrandPrizeOption,
  readGrandPrize,
  writeGrandPrize,
} from "@/lib/grandPrizeConfig";

interface Props {
  totalPeserta: number;
  onMulaiUndian: () => void;
}

export default function HeroSection({ totalPeserta, onMulaiUndian }: Props) {
  const [prize, setPrize] = useState<GrandPrizeOption>(GRAND_PRIZE_OPTIONS[0]);

  useEffect(() => {
    const sync = () => setPrize(readGrandPrize());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(GRAND_PRIZE_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(GRAND_PRIZE_EVENT, sync);
    };
  }, []);

  const currentIndex = GRAND_PRIZE_OPTIONS.findIndex(
    (item) => item.key === prize.key,
  );

  const selectIndex = (idx: number) => {
    const normalized =
      ((idx % GRAND_PRIZE_OPTIONS.length) + GRAND_PRIZE_OPTIONS.length) %
      GRAND_PRIZE_OPTIONS.length;
    const next = writeGrandPrize(GRAND_PRIZE_OPTIONS[normalized].key);
    setPrize(next);
  };

  return (
    <section className="mx-auto max-w-[1400px] px-5 py-8">
      <div className="surface relative overflow-hidden grid gap-7 p-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:p-9">
        {/* Ambient top accent line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/70 to-transparent"
        />

        <div>
          <span className="admin-red inline-flex rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase">
            ● Circuit Showdown — Program Undian 2026
          </span>

          <h1 className="mt-4 text-3xl font-black tracking-tight text-white uppercase sm:text-5xl">
            <span className="block">BELI MOTOR HARIAN,</span>
            <span className="block">MENANGKAN</span>
            <span className="block">
              <span className="text-racing-gradient">{prize.shortLabel}</span>{" "}
              IMPIAN
            </span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300">
            Undian balap lintasan <strong>Racing Track Showdown</strong> dari{" "}
            <strong>PT. Nusantara Sakti Group</strong> untuk 1.000+ peserta.
            Geser slider Grand Prize untuk menentukan hadiah undian aktif.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-full border border-white/10 bg-[#18181d]/90 px-3 py-1.5 text-zinc-200">
              Lintasan: <strong>8 Finalis</strong>
            </span>
            <span className="rounded-full border border-white/10 bg-[#18181d]/90 px-3 py-1.5 text-zinc-200">
              Peserta: <strong>{totalPeserta.toLocaleString("id-ID")}</strong>
            </span>
            <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-amber-300">
              Hadiah: <strong>{prize.shortLabel}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onMulaiUndian}
            className="btn mt-6 px-6 py-3.5 text-xs font-black tracking-widest uppercase"
          >
            Mulai Undian →
          </button>
        </div>

        <div className="group relative rounded-3xl border border-white/12 bg-gradient-to-b from-white/[0.06] via-white/[0.02] to-transparent p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-6">
          {/* Corner racing accents */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-red-500/70 rounded-tl-md"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-amber-400/70 rounded-tr-md"
          />

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">
                Grand Prize Utama
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-white uppercase">
                {prize.namaHadiah}
              </h2>
            </div>
            <span className="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              {prize.badge}
            </span>
          </div>

          <div className="relative mt-4 flex h-72 sm:h-80 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_58%,rgba(239,68,68,0.28),rgba(245,158,11,0.12)_42%,rgba(10,10,14,0.15)_76%)] px-3 py-3">
            {/* Subtle telemetry grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:26px_26px]"
            />

            {/* Soft radial vignette so light JPG edges melt cleanly */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_46%,rgba(9,9,12,0.72)_100%)]"
            />

            {/* Floor glow under the bike */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-5 h-8 w-4/5 rounded-full bg-gradient-to-r from-red-600/35 via-amber-400/35 to-red-600/35 blur-xl"
            />

            <img
              key={prize.key}
              src={prize.fotoUrl}
              alt={prize.namaHadiah}
              className="relative z-10 h-full w-full scale-105 object-contain mix-blend-lighten contrast-105 drop-shadow-[0_22px_34px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-out group-hover:scale-110"
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectIndex(currentIndex - 1)}
                className="admin-dark rounded-xl px-3.5 py-1.5 text-xs transition hover:border-white/25"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={() => selectIndex(currentIndex + 1)}
                className="admin-dark rounded-xl px-3.5 py-1.5 text-xs transition hover:border-white/25"
              >
                Next →
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {GRAND_PRIZE_OPTIONS.map((item, idx) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  aria-label={`Pilih ${item.namaHadiah}`}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    item.key === prize.key
                      ? "w-8 bg-gradient-to-r from-amber-400 to-red-500 shadow-[0_0_12px_rgba(251,191,36,0.5)]"
                      : "w-2.5 bg-white/25 hover:bg-white/45"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
            <span className="text-emerald-400">
              ● Siap Tampil di Layar Event
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
