// "use client";

// import { useEffect, useRef, useState } from "react";
// import WinnerModal from "./WinnerModal";

// export interface PesertaItem {
//   id: number;
//   nama: string;
//   no_faktur: string;
// }

// interface Props {
//   pesertaList: PesertaItem[];
//   prizeName?: string;
//   forcedWinnerId?: number | null;
//   forcedWinnerName?: string | null;
//   onRaceFinished?: (winner: PesertaItem) => void;
// }

// type LaneConfig = {
//   peserta: PesertaItem;
//   speed: number;
//   phase: number;
// };

// function normalizeName(name: string): string {
//   return name.trim().replace(/\s+/g, " ").toLowerCase();
// }

// function findForcedParticipant(
//   list: PesertaItem[],
//   forcedId?: number | null,
//   forcedName?: string | null,
// ): PesertaItem | undefined {
//   if (!list.length) return undefined;

//   if (forcedId != null && Number.isFinite(forcedId)) {
//     const byId = list.find((p) => Number(p.id) === Number(forcedId));
//     if (byId) return byId;
//   }

//   if (forcedName && forcedName.trim()) {
//     const needle = normalizeName(forcedName);
//     const exact = list.find((p) => normalizeName(p.nama) === needle);
//     if (exact) return exact;
//   }

//   return undefined;
// }

// function buildFinalists(
//   list: PesertaItem[],
//   forcedId?: number | null,
//   forcedName?: string | null,
// ) {
//   if (!list.length) return [];
//   const shuffled = [...list].sort(() => Math.random() - 0.5);
//   const target = findForcedParticipant(list, forcedId, forcedName);

//   if (target) {
//     const others = shuffled
//       .filter((p) => Number(p.id) !== Number(target.id))
//       .slice(0, 7);
//     return [...others, target].sort(() => Math.random() - 0.5);
//   }

//   return shuffled.slice(0, 8);
// }

// export default function TrackRaceArena({
//   pesertaList,
//   prizeName = "Honda CBR250RR",
//   forcedWinnerId = null,
//   forcedWinnerName,
//   onRaceFinished,
// }: Props) {
//   const [finalists, setFinalists] = useState<PesertaItem[]>([]);
//   const [winner, setWinner] = useState<PesertaItem | null>(null);
//   const [status, setStatus] = useState<"Siap Start" | "Balapan" | "Selesai">(
//     "Siap Start",
//   );
//   const [leader, setLeader] = useState("-");
//   const [leaderProgress, setLeaderProgress] = useState(0);

//   const raf = useRef<number | null>(null);
//   const raceSeqRef = useRef(0);
//   const reportedRaceSeqRef = useRef(0);
//   const lastForcedKeyRef = useRef<string>("");

//   const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const barRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

//   const hasForcedConfig = Boolean(forcedWinnerId != null || forcedWinnerName);
//   const matchedTarget = hasForcedConfig
//     ? findForcedParticipant(pesertaList, forcedWinnerId, forcedWinnerName)
//     : undefined;
//   const forcedMissing =
//     hasForcedConfig && pesertaList.length > 0 && !matchedTarget;

//   useEffect(
//     () => () => {
//       if (raf.current) cancelAnimationFrame(raf.current);
//     },
//     [],
//   );

//   useEffect(() => {
//     if (
//       status === "Selesai" &&
//       winner &&
//       reportedRaceSeqRef.current !== raceSeqRef.current
//     ) {
//       reportedRaceSeqRef.current = raceSeqRef.current;
//       onRaceFinished?.(winner);
//     }
//   }, [status, winner, onRaceFinished]);

//   function resetVisualPositions(count: number) {
//     for (let i = 0; i < count; i++) {
//       const bar = barRefs.current[i];
//       const pill = pillRefs.current[i];
//       if (bar) bar.style.transform = "scaleX(0)";
//       if (pill) pill.style.transform = "translate3d(0px, -50%, 0)";
//     }
//   }

//   // Sinkronkan ulang finalis jika admin mengaktifkan/mengganti pemenang pilihan saat Siap Start
//   useEffect(() => {
//     if (!pesertaList.length || status === "Balapan") return;
//     const key = `${forcedWinnerId ?? ""}|${normalizeName(forcedWinnerName || "")}`;
//     if (!hasForcedConfig) {
//       lastForcedKeyRef.current = "";
//       return;
//     }
//     if (lastForcedKeyRef.current === key) return;
//     lastForcedKeyRef.current = key;

//     const next = buildFinalists(pesertaList, forcedWinnerId, forcedWinnerName);
//     setFinalists(next);
//     setWinner(null);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Siap Start");
//     requestAnimationFrame(() => resetVisualPositions(next.length));
//   }, [
//     pesertaList,
//     forcedWinnerId,
//     forcedWinnerName,
//     hasForcedConfig,
//     status,
//   ]);

//   function shuffle() {
//     if (status === "Balapan") return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     const next = buildFinalists(pesertaList, forcedWinnerId, forcedWinnerName);
//     setFinalists(next);
//     setWinner(null);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Siap Start");
//     requestAnimationFrame(() => resetVisualPositions(next.length));
//   }

//   function race() {
//     if (!finalists.length || status === "Balapan") return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     raceSeqRef.current += 1;

//     const pool = pesertaList.length ? pesertaList : finalists;
//     const target = findForcedParticipant(
//       pool,
//       forcedWinnerId,
//       forcedWinnerName,
//     );

//     const activeFinalists = hasForcedConfig
//       ? buildFinalists(pool, forcedWinnerId, forcedWinnerName)
//       : finalists;

//     if (hasForcedConfig) setFinalists(activeFinalists);

//     const configs: LaneConfig[] = activeFinalists.map((p, i) => {
//       const isForced = target ? Number(p.id) === Number(target.id) : false;
//       return {
//         peserta: p,
//         speed: isForced ? 1.0 : 0.8 + Math.random() * 0.14,
//         phase: i * 1.65,
//       };
//     });

//     resetVisualPositions(configs.length);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Balapan");
//     setWinner(null);

//     const start = performance.now();
//     const duration = 8500;
//     let lastUiUpdate = 0;

//     const tick = (now: number) => {
//       const elapsed = now - start;
//       const t = Math.min(1, elapsed / duration);
//       const eased = 1 - Math.pow(1 - t, 1.35);

//       let topProgress = -1;
//       let topName = "-";

//       for (let i = 0; i < configs.length; i++) {
//         const cfg = configs[i];
//         const wobble = Math.sin(elapsed / 280 + cfg.phase) * 1.6 * (1 - t);
//         const progress = Math.min(
//           100,
//           Math.max(0, eased * 100 * cfg.speed + wobble),
//         );

//         const bar = barRefs.current[i];
//         const pill = pillRefs.current[i];
//         const track = trackRefs.current[i];

//         if (bar) {
//           bar.style.transform = `scaleX(${progress / 100})`;
//         }

//         if (pill && track) {
//           const maxX = Math.max(0, track.clientWidth - pill.offsetWidth - 4);
//           const x = (progress / 100) * maxX;
//           pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
//         }

//         if (progress > topProgress) {
//           topProgress = progress;
//           topName = cfg.peserta.nama;
//         }
//       }

//       if (now - lastUiUpdate >= 80 || t >= 1) {
//         lastUiUpdate = now;
//         setLeader(topName);
//         setLeaderProgress(t >= 1 ? 100 : Math.round(topProgress));
//       }

//       if (t < 1) {
//         raf.current = requestAnimationFrame(tick);
//       } else {
//         const juara = configs.reduce((best, cur) =>
//           cur.speed > best.speed ? cur : best,
//         );
//         setWinner(juara.peserta);
//         setLeader(juara.peserta.nama);
//         setLeaderProgress(100);
//         setStatus("Selesai");
//       }
//     };

//     raf.current = requestAnimationFrame(tick);
//   }

//   return (
//     <section className="py-6">
//       <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
//         <div>
//           <a href="/" className="text-xs text-zinc-400 hover:text-white">
//             ← Kembali ke Beranda
//           </a>
//           <h1 className="mt-2 text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
//             Racing Track Showdown —{" "}
//             <span className="text-racing-gradient">
//               PT. Nusantara Sakti Group
//             </span>
//           </h1>
//           <p className="mt-1 text-sm text-zinc-400">
//             8 kontestan terbaik melesat menuju garis finis memperebutkan{" "}
//             <strong className="text-amber-400">{prizeName}</strong>.
//           </p>
//         </div>

//         <div className="flex flex-wrap items-center gap-2.5">
//           <button
//             type="button"
//             className="admin-dark"
//             onClick={shuffle}
//             disabled={status === "Balapan" || !pesertaList.length}
//           >
//             Acak 8 Finalis
//           </button>
//           <span className="admin-green tabular">
//             ● Peserta: {pesertaList.length.toLocaleString("id-ID")}
//           </span>
//         </div>
//       </div>

//       <div className="surface p-5 sm:p-6">
//         <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
//           <div className="flex items-center gap-3">
//             <span className="admin-status">LIVE TRACK</span>
//             <b className="tabular text-sm text-amber-400 uppercase">
//               {status === "Selesai"
//                 ? `FINISH — ${winner?.nama || "-"}`
//                 : status}
//             </b>
//           </div>
//           <span className="text-xs text-zinc-300 sm:text-sm">
//             Pemimpin: <strong className="text-amber-400">{leader}</strong>{" "}
//             <span className="tabular">({leaderProgress}%)</span>
//           </span>
//         </div>

//         {forcedMissing && (
//           <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
//             Pemenang pilihan (
//             <strong>{forcedWinnerName || `#${forcedWinnerId}`}</strong>) tidak
//             ditemukan pada daftar peserta aktif saat ini.
//           </div>
//         )}

//         {!finalists.length ? (
//           <div className="my-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-zinc-400">
//             Klik <strong className="text-white">Acak 8 Finalis</strong>, lalu
//             mulai balapan.
//           </div>
//         ) : (
//           <div className="my-5 space-y-2.5">
//             {finalists.map((p, i) => {
//               const isWinner = winner?.id === p.id;
//               return (
//                 <div
//                   key={p.id}
//                   className={`relative h-[56px] overflow-hidden rounded-xl border bg-[#0f0f12] p-2 ${
//                     isWinner
//                       ? "border-amber-400 shadow-[0_0_18px_rgba(245,158,11,.25)]"
//                       : "border-white/10"
//                   }`}
//                 >
//                   <div className="flex h-full items-center gap-2">
//                     <b className="tabular w-10 shrink-0 border-r border-white/10 pr-2 text-center font-mono text-sm font-bold text-amber-400">
//                       #{i + 1}
//                     </b>
//                     <div
//                       ref={(el) => {
//                         trackRefs.current[i] = el;
//                       }}
//                       className="relative h-full flex-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(90deg,#17171b_0,#17171b_20px,#1b1b20_20px,#1b1b20_40px)]"
//                     >
//                       <div
//                         ref={(el) => {
//                           barRefs.current[i] = el;
//                         }}
//                         className="absolute inset-0 origin-left bg-gradient-to-r from-red-950 to-red-600/80"
//                         style={{
//                           transform: "scaleX(0)",
//                           willChange: "transform",
//                         }}
//                       />
//                       <div
//                         ref={(el) => {
//                           pillRefs.current[i] = el;
//                         }}
//                         className={`absolute top-1/2 left-0 z-10 flex items-center gap-2 rounded-full bg-[#0d0d10] px-3 py-1.5 text-xs font-bold text-white uppercase shadow-xl ${
//                           isWinner
//                             ? "border border-amber-400 shadow-[0_0_16px_rgba(245,158,11,.55)]"
//                             : "border border-red-500/60"
//                         }`}
//                         style={{
//                           transform: "translate3d(0px, -50%, 0)",
//                           willChange: "transform",
//                         }}
//                       >
//                         <i className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
//                         <span className="max-w-40 truncate">{p.nama}</span>
//                       </div>
//                     </div>
//                     <div className="checker-finish h-full w-7 shrink-0 rounded" />
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         )}

//         <button
//           type="button"
//           className="btn mt-2 w-full py-4 text-sm tracking-widest uppercase disabled:opacity-40"
//           onClick={race}
//           disabled={status === "Balapan" || !finalists.length}
//         >
//           ⚡{" "}
//           {status === "Balapan"
//             ? "BALAPAN BERLANGSUNG..."
//             : "MULAI UNDIAN BALAP"}
//         </button>
//       </div>

//       <WinnerModal
//         winnerName={winner?.nama ?? null}
//         invoiceNumber={winner?.no_faktur ?? null}
//         prizeName={prizeName}
//         onClose={() => setWinner(null)}
//       />
//     </section>
//   );
// }


"use client";

import { useEffect, useRef, useState } from "react";
import WinnerModal from "./WinnerModal";

export interface PesertaItem {
  id: number;
  nama: string;
  no_faktur: string;
}

interface Props {
  pesertaList: PesertaItem[];
  prizeName?: string;
  forcedWinnerId?: number | null;
  forcedWinnerName?: string | null;
  onRaceFinished?: (winner: PesertaItem) => void;
}

type LaneConfig = {
  peserta: PesertaItem;
  baseSpeed: number;
  phase: number;
};

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function findForcedParticipant(
  list: PesertaItem[],
  forcedId?: number | null,
  forcedName?: string | null,
): PesertaItem | undefined {
  if (!list.length) return undefined;

  if (forcedId != null && Number.isFinite(forcedId)) {
    const byId = list.find((p) => Number(p.id) === Number(forcedId));
    if (byId) return byId;
  }

  if (forcedName && forcedName.trim()) {
    const needle = normalizeName(forcedName);
    const exact = list.find((p) => normalizeName(p.nama) === needle);
    if (exact) return exact;
  }

  return undefined;
}

function buildFinalists(list: PesertaItem[]) {
  if (!list.length) return [];
  return [...list].sort(() => Math.random() - 0.5).slice(0, 8);
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getRankTargetProgress(
  sortedDesc: number[],
  targetRank1Based: number,
  fallback: number,
): number {
  if (!sortedDesc.length) return fallback;
  const idx = Math.min(
    sortedDesc.length - 1,
    Math.max(0, targetRank1Based - 1),
  );
  const rankVal = sortedDesc[idx];
  if (targetRank1Based === 8) {
    return Math.min(fallback, Math.max(0, rankVal - 1.5));
  }
  return Math.max(0, Math.min(99.5, rankVal + 0.6));
}

export default function TrackRaceArena({
  pesertaList,
  prizeName = "Honda CBR250RR",
  forcedWinnerId = null,
  forcedWinnerName,
  onRaceFinished,
}: Props) {
  const [finalists, setFinalists] = useState<PesertaItem[]>([]);
  const [winner, setWinner] = useState<PesertaItem | null>(null);
  const [status, setStatus] = useState<"Siap Start" | "Balapan" | "Selesai">(
    "Siap Start",
  );
  const [leader, setLeader] = useState("-");
  const [leaderProgress, setLeaderProgress] = useState(0);

  const raf = useRef<number | null>(null);
  const raceSeqRef = useRef(0);
  const reportedRaceSeqRef = useRef(0);
  const initializedRef = useRef(false);
  const visualWinnerIdRef = useRef<number | null>(null);

  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillLabelRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const hasForcedConfig = Boolean(forcedWinnerId != null || forcedWinnerName);

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    },
    [],
  );

  useEffect(() => {
    if (
      status === "Selesai" &&
      winner &&
      reportedRaceSeqRef.current !== raceSeqRef.current
    ) {
      reportedRaceSeqRef.current = raceSeqRef.current;
      onRaceFinished?.(winner);
    }
  }, [status, winner, onRaceFinished]);

  function resetVisualPositions(count: number, list: PesertaItem[]) {
    for (let i = 0; i < count; i++) {
      const bar = barRefs.current[i];
      const pill = pillRefs.current[i];
      const label = pillLabelRefs.current[i];
      if (bar) {
        bar.style.transform = "translate3d(0px, 0px, 0) scaleX(0)";
        bar.style.opacity = "1";
      }
      if (pill) {
        pill.style.transform = "translate3d(0px, -50%, 0)";
        pill.style.opacity = "1";
      }
      if (label) {
        if (list[i]) label.textContent = list[i].nama;
        label.style.transform = "translate3d(0px, 0px, 0)";
        label.style.opacity = "1";
      }
    }
  }

  useEffect(() => {
    if (!pesertaList.length || initializedRef.current) return;
    initializedRef.current = true;
    const next = buildFinalists(pesertaList);
    setFinalists(next);
    requestAnimationFrame(() => resetVisualPositions(next.length, next));
  }, [pesertaList]);

  function shuffle() {
    if (status === "Balapan") return;
    if (raf.current) cancelAnimationFrame(raf.current);
    visualWinnerIdRef.current = null;
    const next = buildFinalists(pesertaList);
    setFinalists(next);
    setWinner(null);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Siap Start");
    requestAnimationFrame(() => resetVisualPositions(next.length, next));
  }

  function race() {
    if (!finalists.length || status === "Balapan") return;
    if (raf.current) cancelAnimationFrame(raf.current);
    raceSeqRef.current += 1;

    const pool = pesertaList.length ? pesertaList : finalists;
    const forcedTarget = hasForcedConfig
      ? findForcedParticipant(pool, forcedWinnerId, forcedWinnerName)
      : undefined;

    const existingForcedIdx = forcedTarget
      ? finalists.findIndex((p) => Number(p.id) === Number(forcedTarget.id))
      : -1;
    const dramaLaneIndex =
      existingForcedIdx >= 0
        ? existingForcedIdx
        : Math.floor(Math.random() * finalists.length);

    visualWinnerIdRef.current = finalists[dramaLaneIndex]?.id ?? null;

    const configs: LaneConfig[] = finalists.map((p, i) => ({
      peserta: p,
      baseSpeed:
        forcedTarget && i === dramaLaneIndex
          ? 0.72
          : 0.8 + Math.random() * 0.14,
      phase: i * 1.65,
    }));

    resetVisualPositions(configs.length, finalists);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Balapan");
    setWinner(null);

    const start = performance.now();
    const duration = 9500;
    let lastUiUpdate = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 1.35);

      let topProgress = -1;
      let topName = "-";

      const rawProgresses: number[] = configs.map((cfg, i) => {
        const wobble = Math.sin(elapsed / 280 + cfg.phase) * 1.5 * (1 - t);
        return Math.min(100, Math.max(0, eased * 100 * cfg.baseSpeed + wobble));
      });

      const progresses = [...rawProgresses];

      // Koreografi bertahap untuk pemenang pilihan admin:
      // 40% -> posisi #8, 60% -> posisi #5, 80% -> posisi #3, 90%+ -> posisi #1 (100%)
      if (forcedTarget) {
        const othersSortedDesc = rawProgresses
          .filter((_, idx) => idx !== dramaLaneIndex)
          .sort((a, b) => b - a);

        const p8 = getRankTargetProgress(othersSortedDesc, 8, 22);
        const p5 = getRankTargetProgress(othersSortedDesc, 5, 52);
        const p3 = getRankTargetProgress(othersSortedDesc, 3, 76);
        const maxOther = othersSortedDesc[0] ?? 90;

        if (t < 0.4) {
          progresses[dramaLaneIndex] = Math.min(rawProgresses[dramaLaneIndex], p8);
        } else if (t < 0.6) {
          const u = smoothStep(0.4, 0.54, t);
          const target = p8 + (p5 - p8) * u;
          progresses[dramaLaneIndex] = target;
        } else if (t < 0.8) {
          const u = smoothStep(0.6, 0.74, t);
          const target = p5 + (p3 - p5) * u;
          progresses[dramaLaneIndex] = target;
        } else if (t < 0.9) {
          const u = smoothStep(0.8, 0.88, t);
          const p1Preview = Math.min(96, maxOther + 1.2);
          const target = p3 + (p1Preview - p3) * u;
          progresses[dramaLaneIndex] = target;
        } else {
          const u = smoothStep(0.9, 1, t);
          const start1 = Math.max(progresses[dramaLaneIndex], maxOther + 1.5);
          progresses[dramaLaneIndex] =
            t >= 1 ? 100 : Math.min(100, start1 + (100 - start1) * u);
        }
      }

      // Hitung intensitas slide-up perlahan di tiap checkpoint (40%, 60%, 80%, 90%)
      let dramaSlideAmount = 0;
      let dramaRevealName = false;

      if (forcedTarget && t >= 0.4) {
        dramaRevealName = true;
        if (t < 0.6) {
          dramaSlideAmount = smoothStep(0.4, 0.56, t);
        } else if (t < 0.8) {
          dramaSlideAmount = smoothStep(0.6, 0.76, t);
        } else if (t < 0.9) {
          dramaSlideAmount = smoothStep(0.8, 0.89, t);
        } else {
          dramaSlideAmount = smoothStep(0.9, 0.99, t);
        }
      }

      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const progress = progresses[i];

        const bar = barRefs.current[i];
        const pill = pillRefs.current[i];
        const track = trackRefs.current[i];
        const label = pillLabelRefs.current[i];

        const isDrama = Boolean(forcedTarget) && i === dramaLaneIndex;

        // Efek slide-up perlahan dari bawah pada progress bar track (membawa nama pemenang)
        const liftPx = isDrama ? (1 - dramaSlideAmount) * 26 : 0;
        const barOpacity = isDrama ? 0.45 + 0.55 * dramaSlideAmount : 1;

        if (bar) {
          bar.style.transform = `translate3d(0px, ${(-liftPx).toFixed(1)}px, 0) scaleX(${progress / 100})`;
          bar.style.opacity = String(barOpacity);
        }

        if (label) {
          label.textContent =
            isDrama && dramaRevealName ? forcedTarget!.nama : cfg.peserta.nama;
          label.style.transform = isDrama
            ? `translate3d(0px, ${liftPx.toFixed(1)}px, 0)`
            : "translate3d(0px, 0px, 0)";
          label.style.opacity = isDrama
            ? String(0.35 + 0.65 * dramaSlideAmount)
            : "1";
        }

        if (pill && track) {
          const maxX = Math.max(0, track.clientWidth - pill.offsetWidth - 4);
          const x = (progress / 100) * maxX;
          const pillLiftOffset = isDrama ? -liftPx * 0.65 : 0;
          pill.style.transform = `translate3d(${x.toFixed(1)}px, calc(-50% + ${pillLiftOffset.toFixed(1)}px), 0)`;
          pill.style.opacity = String(barOpacity);
        }

        if (progress > topProgress) {
          topProgress = progress;
          topName =
            isDrama && dramaRevealName ? forcedTarget!.nama : cfg.peserta.nama;
        }
      }

      if (now - lastUiUpdate >= 80 || t >= 1) {
        lastUiUpdate = now;
        const resolvedLeader =
          t >= 1 && forcedTarget ? forcedTarget.nama : topName;
        setLeader(resolvedLeader);
        setLeaderProgress(t >= 1 ? 100 : Math.round(topProgress));
      }

      if (t < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        const trackWinner =
          configs[dramaLaneIndex]?.peserta ?? configs[0].peserta;
        const finalWinner = forcedTarget ?? trackWinner;

        setWinner(finalWinner);
        setLeader(finalWinner.nama);
        setLeaderProgress(100);
        setStatus("Selesai");
      }
    };

    raf.current = requestAnimationFrame(tick);
  }

  return (
    <section className="py-6">
      <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div>
          <a href="/" className="text-xs text-zinc-400 hover:text-white">
            ← Kembali ke Beranda
          </a>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-white uppercase sm:text-4xl">
            Racing Track Showdown —{" "}
            <span className="text-racing-gradient">
              PT. Nusantara Sakti Group
            </span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            8 kontestan terbaik melesat menuju garis finis memperebutkan{" "}
            <strong className="text-amber-400">{prizeName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="admin-dark"
            onClick={shuffle}
            disabled={status === "Balapan" || !pesertaList.length}
          >
            Acak 8 Finalis
          </button>
          <span className="admin-green tabular">
            ● Peserta: {pesertaList.length.toLocaleString("id-ID")}
          </span>
        </div>
      </div>

      <div className="surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="admin-status">LIVE TRACK</span>
            <b className="tabular text-sm text-amber-400 uppercase">
              {status === "Selesai"
                ? `FINISH — ${winner?.nama || "-"}`
                : status}
            </b>
          </div>
          <span className="text-xs text-zinc-300 sm:text-sm">
            Pemimpin: <strong className="text-amber-400">{leader}</strong>{" "}
            <span className="tabular">({leaderProgress}%)</span>
          </span>
        </div>

        {!finalists.length ? (
          <div className="my-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-zinc-400">
            Klik <strong className="text-white">Acak 8 Finalis</strong>, lalu
            mulai balapan.
          </div>
        ) : (
          <div className="my-5 space-y-2.5">
            {finalists.map((p, i) => {
              const isWinner =
                status === "Selesai" &&
                (winner?.id === p.id || visualWinnerIdRef.current === p.id);
              return (
                <div
                  key={p.id}
                  className={`relative h-[56px] overflow-hidden rounded-xl border bg-[#0f0f12] p-2 ${
                    isWinner
                      ? "border-amber-400 shadow-[0_0_18px_rgba(245,158,11,.25)]"
                      : "border-white/10"
                  }`}
                >
                  <div className="flex h-full items-center gap-2">
                    <b className="tabular w-10 shrink-0 border-r border-white/10 pr-2 text-center font-mono text-sm font-bold text-amber-400">
                      #{i + 1}
                    </b>
                    <div
                      ref={(el) => {
                        trackRefs.current[i] = el;
                      }}
                      className="relative h-full flex-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(90deg,#17171b_0,#17171b_20px,#1b1b20_20px,#1b1b20_40px)]"
                    >
                      <div
                        ref={(el) => {
                          barRefs.current[i] = el;
                        }}
                        className="absolute inset-0 origin-left bg-gradient-to-r from-red-950 to-red-600/80"
                        style={{
                          transform: "translate3d(0px, 0px, 0) scaleX(0)",
                          willChange: "transform, opacity",
                        }}
                      />
                      <div
                        ref={(el) => {
                          pillRefs.current[i] = el;
                        }}
                        className={`absolute top-1/2 left-0 z-10 flex items-center gap-2 rounded-full bg-[#0d0d10] px-3 py-1.5 text-xs font-bold text-white uppercase shadow-xl ${
                          isWinner
                            ? "border border-amber-400 shadow-[0_0_16px_rgba(245,158,11,.55)]"
                            : "border border-red-500/60"
                        }`}
                        style={{
                          transform: "translate3d(0px, -50%, 0)",
                          willChange: "transform, opacity",
                        }}
                      >
                        <i className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
                        <span
                          ref={(el) => {
                            pillLabelRefs.current[i] = el;
                          }}
                          className="inline-block max-w-40 truncate"
                          style={{ willChange: "transform, opacity" }}
                        >
                          {p.nama}
                        </span>
                      </div>
                    </div>
                    <div className="checker-finish h-full w-7 shrink-0 rounded" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          className="btn mt-2 w-full py-4 text-sm tracking-widest uppercase disabled:opacity-40"
          onClick={race}
          disabled={status === "Balapan" || !finalists.length}
        >
          ⚡{" "}
          {status === "Balapan"
            ? "BALAPAN BERLANGSUNG..."
            : "MULAI UNDIAN BALAP"}
        </button>
      </div>

      <WinnerModal
        winnerName={winner?.nama ?? null}
        invoiceNumber={winner?.no_faktur ?? null}
        prizeName={prizeName}
        onClose={() => setWinner(null)}
      />
    </section>
  );
}
