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
//   baseSpeed: number;
//   phase: number;
//   waveAmp: number;
//   waveFreq: number;
// };

// const MAX_FULL_FLIP_ITEMS = 120;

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

// function smoothStep(edge0: number, edge1: number, x: number): number {
//   if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
//   const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
//   return t * t * (3 - 2 * t);
// }

// export default function TrackRaceArena({
//   pesertaList,
//   prizeName = "Honda CBR250RR",
//   forcedWinnerId = null,
//   forcedWinnerName,
//   onRaceFinished,
// }: Props) {
//   const [displayOrder, setDisplayOrder] = useState<number[]>([]);
//   const [surgeLanes, setSurgeLanes] = useState<Record<number, boolean>>({});
//   const [winner, setWinner] = useState<PesertaItem | null>(null);
//   const [status, setStatus] = useState<"Siap Start" | "Balapan" | "Selesai">(
//     "Siap Start",
//   );
//   const [leader, setLeader] = useState("-");
//   const [leaderProgress, setLeaderProgress] = useState(0);

//   const raf = useRef<number | null>(null);
//   const raceSeqRef = useRef(0);
//   const reportedRaceSeqRef = useRef(0);
//   const forcedLockedAt95Ref = useRef(false);
//   const surgeTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>(
//     {},
//   );

//   const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const prevTopsRef = useRef<number[]>([]);
//   const prevSlotByLaneRef = useRef<Record<number, number>>({});
//   const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const barRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

//   const hasForcedConfig = Boolean(forcedWinnerId != null || forcedWinnerName);
//   const isLargePool = pesertaList.length > MAX_FULL_FLIP_ITEMS;

//   useEffect(
//     () => () => {
//       if (raf.current) cancelAnimationFrame(raf.current);
//       Object.values(surgeTimersRef.current).forEach(clearTimeout);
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
//     prevTopsRef.current = [];
//     prevSlotByLaneRef.current = {};
//     forcedLockedAt95Ref.current = false;
//     setSurgeLanes({});
//     for (let i = 0; i < count; i++) {
//       const bar = barRefs.current[i];
//       const pill = pillRefs.current[i];
//       const row = rowRefs.current[i];
//       if (bar) {
//         bar.style.transform = "scaleX(0)";
//         bar.style.opacity = "0.92";
//       }
//       if (pill) {
//         pill.style.transform = "translate3d(0px, -50%, 0)";
//       }
//       if (row) {
//         row.style.transition = "none";
//         row.style.transform = "translate3d(0, 0, 0)";
//       }
//     }
//   }

//   // Sinkronkan urutan awal saat seluruh pesertaList dimuat
//   useEffect(() => {
//     if (!pesertaList.length || status === "Balapan") return;
//     const initial = pesertaList.map((_, i) => i);
//     setDisplayOrder(initial);
//     requestAnimationFrame(() => resetVisualPositions(pesertaList.length));
//   }, [pesertaList, status]);

//   // FLIP animation untuk seluruh peserta yang ada (di-guard viewport jika jumlahnya sangat besar)
//   useEffect(() => {
//     if (!displayOrder.length) return;
//     const prevTops = prevTopsRef.current;
//     const prevSlots = prevSlotByLaneRef.current;
//     const nextTops: number[] = [];
//     const nextSlots: Record<number, number> = {};
//     const newlyClimbed: number[] = [];
//     const viewHeight =
//       typeof window !== "undefined" ? window.innerHeight : 900;

//     displayOrder.forEach((laneIdx, slotPos) => {
//       nextSlots[laneIdx] = slotPos;
//       const oldSlot = prevSlots[laneIdx];
//       if (
//         status === "Balapan" &&
//         typeof oldSlot === "number" &&
//         slotPos < oldSlot
//       ) {
//         newlyClimbed.push(laneIdx);
//       }

//       const el = rowRefs.current[slotPos];
//       if (!el) return;
//       const rect = el.getBoundingClientRect();
//       nextTops[laneIdx] = rect.top;

//       const inViewport = rect.bottom >= -120 && rect.top <= viewHeight + 120;
//       if (isLargePool && !inViewport) return;

//       const oldTop = prevTops[laneIdx];
//       if (typeof oldTop === "number" && oldTop !== rect.top) {
//         const deltaY = oldTop - rect.top;
//         if (Math.abs(deltaY) < 1800) {
//           el.style.transition = "none";
//           el.style.transform = `translate3d(0, ${deltaY.toFixed(1)}px, 0)`;
//           requestAnimationFrame(() => {
//             el.style.transition =
//               "transform 650ms cubic-bezier(0.16, 1, 0.3, 1)";
//             el.style.transform = "translate3d(0, 0, 0)";
//           });
//         }
//       }
//     });

//     prevTopsRef.current = nextTops;
//     prevSlotByLaneRef.current = nextSlots;

//     if (newlyClimbed.length) {
//       const cappedClimbs = newlyClimbed.slice(0, 12);
//       setSurgeLanes((curr) => {
//         const copy = { ...curr };
//         cappedClimbs.forEach((laneIdx) => {
//           copy[laneIdx] = true;
//           if (surgeTimersRef.current[laneIdx]) {
//             clearTimeout(surgeTimersRef.current[laneIdx]);
//           }
//           surgeTimersRef.current[laneIdx] = setTimeout(() => {
//             setSurgeLanes((prev) => {
//               const next = { ...prev };
//               delete next[laneIdx];
//               return next;
//             });
//           }, 520);
//         });
//         return copy;
//       });
//     }
//   }, [displayOrder, status, isLargePool]);

//   function shuffle() {
//     if (status === "Balapan" || !pesertaList.length) return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     const indices = pesertaList.map((_, i) => i);
//     for (let i = indices.length - 1; i > 0; i--) {
//       const j = Math.floor(Math.random() * (i + 1));
//       [indices[i], indices[j]] = [indices[j], indices[i]];
//     }
//     setDisplayOrder(indices);
//     setWinner(null);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Siap Start");
//     requestAnimationFrame(() => resetVisualPositions(pesertaList.length));
//   }

//   function race() {
//     if (!pesertaList.length || status === "Balapan") return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     raceSeqRef.current += 1;
//     forcedLockedAt95Ref.current = false;

//     const forcedTarget = hasForcedConfig
//       ? findForcedParticipant(pesertaList, forcedWinnerId, forcedWinnerName)
//       : undefined;

//     const forcedLaneIndex = forcedTarget
//       ? pesertaList.findIndex(
//           (p) => Number(p.id) === Number(forcedTarget.id),
//         )
//       : -1;
//     const leadLaneIndex = forcedLaneIndex >= 0 ? forcedLaneIndex : 0;

//     const configs: LaneConfig[] = pesertaList.map((p) => ({
//       peserta: p,
//       baseSpeed: 0.78 + Math.random() * 0.16,
//       phase: Math.random() * Math.PI * 2,
//       waveAmp: 4.5 + Math.random() * 4.5,
//       waveFreq: 0.0022 + Math.random() * 0.0016,
//     }));

//     const initialOrder =
//       displayOrder.length === configs.length
//         ? [...displayOrder]
//         : configs.map((_, i) => i);
//     setDisplayOrder(initialOrder);
//     resetVisualPositions(configs.length);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Balapan");
//     setWinner(null);

//     const start = performance.now();
//     const duration = 10500;
//     let lastUiUpdate = 0;
//     let lastReorder = 0;
//     const prevProgress = configs.map(() => 0);
//     const smoothedScores = configs.map((_, i) => 100 - (i % 100));

//     const tick = (now: number) => {
//       const elapsed = now - start;
//       const t = Math.min(1, elapsed / duration);
//       const eased = 1 - Math.pow(1 - t, 1.25);

//       const progresses: number[] = [];
//       const rankScores: number[] = [];

//       for (let i = 0; i < configs.length; i++) {
//         const cfg = configs[i];
//         const isLeadLane = Boolean(forcedTarget) && i === leadLaneIndex;

//         const wave =
//           (Math.sin(elapsed * cfg.waveFreq + cfg.phase) * 0.7 +
//             Math.sin(elapsed * cfg.waveFreq * 0.55 + cfg.phase * 1.7) * 0.3) *
//           cfg.waveAmp *
//           (1 - smoothStep(0.88, 1, t));

//         let progress = Math.min(
//           100,
//           Math.max(0, eased * 100 * cfg.baseSpeed + wave * 0.16),
//         );

//         if (isLeadLane) {
//           const pullToFinish = smoothStep(0.68, 0.96, t);
//           progress = progress * (1 - pullToFinish) + 100 * pullToFinish;
//           if (t >= 0.95) {
//             progress = Math.max(progress, 95 + ((t - 0.95) / 0.05) * 5);
//           }
//           if (t >= 1) progress = 100;
//         } else if (t >= 1) {
//           progress = Math.min(97.5, Math.max(prevProgress[i], progress));
//         }

//         progress = Math.max(prevProgress[i], progress);
//         prevProgress[i] = progress;
//         progresses[i] = progress;

//         const targetScore = isLeadLane
//           ? progress + wave * 0.9 + smoothStep(0.68, 0.96, t) * 45
//           : progress + wave * 0.9;

//         smoothedScores[i] += (targetScore - smoothedScores[i]) * 0.08;
//         rankScores[i] = smoothedScores[i];

//         const bar = barRefs.current[i];
//         const pill = pillRefs.current[i];
//         const track = trackRefs.current[i];

//         if (bar) {
//           bar.style.transform = `scaleX(${progress / 100})`;
//           bar.style.opacity = isLeadLane && t >= 0.85 ? "1" : "0.92";
//         }

//         if (pill && track) {
//           const maxX = Math.max(0, track.clientWidth - pill.offsetWidth);
//           const x = t >= 1 && isLeadLane ? maxX : (progress / 100) * maxX;
//           pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
//         }
//       }

//       if (
//         Boolean(forcedTarget) &&
//         (progresses[leadLaneIndex] ?? 0) >= 95
//       ) {
//         forcedLockedAt95Ref.current = true;
//       }

//       const reorderInterval = forcedLockedAt95Ref.current
//         ? 180
//         : t < 0.95
//           ? 700
//           : 320;

//       if (now - lastReorder >= reorderInterval || t >= 1) {
//         lastReorder = now;

//         setDisplayOrder((curr) => {
//           const base =
//             curr.length === configs.length ? [...curr] : initialOrder;

//           if (forcedLockedAt95Ref.current || t >= 1) {
//             if (forcedTarget) {
//               const rest = base.filter((idx) => idx !== leadLaneIndex);
//               return [leadLaneIndex, ...rest];
//             }
//             return configs
//               .map((_, i) => i)
//               .sort((a, b) => rankScores[b] - rankScores[a]);
//           }

//           const next = [...base];
//           let swaps = 0;
//           const maxSwaps = isLargePool ? 8 : 2;
//           for (let pos = 0; pos < next.length - 1 && swaps < maxSwaps; pos++) {
//             const a = next[pos];
//             const b = next[pos + 1];
//             if (rankScores[b] - rankScores[a] > 2.2) {
//               next[pos] = b;
//               next[pos + 1] = a;
//               swaps += 1;
//             }
//           }
//           return next;
//         });
//       }

//       if (now - lastUiUpdate >= 90 || t >= 1) {
//         lastUiUpdate = now;
//         const leaderIdx =
//           (forcedLockedAt95Ref.current || t >= 1) && forcedTarget
//             ? leadLaneIndex
//             : rankScores.reduce(
//                 (bestIdx, val, idx) =>
//                   val > rankScores[bestIdx] ? idx : bestIdx,
//                 0,
//               );
//         setLeader(
//           (forcedLockedAt95Ref.current || t >= 1) && forcedTarget
//             ? forcedTarget.nama
//             : configs[leaderIdx]?.peserta.nama ?? "-",
//         );
//         setLeaderProgress(
//           t >= 1 ? 100 : Math.round(progresses[leaderIdx] ?? 0),
//         );
//       }

//       if (t < 1) {
//         raf.current = requestAnimationFrame(tick);
//       } else {
//         for (let i = 0; i < configs.length; i++) {
//           const isLead = forcedTarget ? i === leadLaneIndex : i === 0;
//           const bar = barRefs.current[i];
//           const pill = pillRefs.current[i];
//           const track = trackRefs.current[i];
//           const pct = isLead ? 100 : Math.min(97.5, progresses[i]);

//           if (bar) {
//             bar.style.transform = `scaleX(${pct / 100})`;
//             bar.style.opacity = isLead ? "1" : "0.85";
//           }
//           if (pill && track) {
//             const maxX = Math.max(0, track.clientWidth - pill.offsetWidth);
//             const x = isLead ? maxX : (pct / 100) * maxX;
//             pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
//           }
//         }

//         const finalWinner =
//           forcedTarget ?? configs[leadLaneIndex]?.peserta ?? pesertaList[0];

//         setWinner(finalWinner);
//         setLeader(finalWinner.nama);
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
//             Seluruh peserta ({pesertaList.length.toLocaleString("id-ID")})
//             melesat menuju garis finis memperebutkan{" "}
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
//             Acak Semua Peserta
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

//         {!pesertaList.length ? (
//           <div className="my-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-zinc-400">
//             Belum ada peserta aktif untuk memulai balapan.
//           </div>
//         ) : (
//           <div className="my-5 max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
//             {displayOrder.map((laneIdx, slotPos) => {
//               const p = pesertaList[laneIdx];
//               if (!p) return null;
//               const isWinner =
//                 status === "Selesai" &&
//                 (winner?.id === p.id || (hasForcedConfig && slotPos === 0));
//               const isSurging = Boolean(surgeLanes[laneIdx]);
//               return (
//                 <div
//                   key={p.id}
//                   ref={(el) => {
//                     rowRefs.current[slotPos] = el;
//                   }}
//                   className={`relative h-[56px] overflow-hidden rounded-xl border bg-[#0f0f12] p-2 ${
//                     isWinner
//                       ? "border-amber-400 shadow-[0_0_18px_rgba(245,158,11,.25)]"
//                       : isSurging
//                         ? "border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,.15)]"
//                         : "border-white/10"
//                   }`}
//                 >
//                   <div className="flex h-full items-center gap-2">
//                     <b className="tabular w-12 shrink-0 border-r border-white/10 pr-2 text-center font-mono text-sm font-bold text-amber-400">
//                       #{slotPos + 1}
//                     </b>
//                     <div
//                       ref={(el) => {
//                         trackRefs.current[laneIdx] = el;
//                       }}
//                       className="relative h-full flex-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(90deg,#17171b_0,#17171b_20px,#1b1b20_20px,#1b1b20_40px)]"
//                     >
//                       <div
//                         ref={(el) => {
//                           barRefs.current[laneIdx] = el;
//                         }}
//                         className="absolute inset-0 origin-left bg-gradient-to-r from-red-950 to-red-600/80"
//                         style={{
//                           transform: "scaleX(0)",
//                           willChange: "transform, opacity",
//                         }}
//                       />
//                       <div
//                         ref={(el) => {
//                           pillRefs.current[laneIdx] = el;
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
//                         <span className="inline-block max-w-40 truncate">
//                           {p.nama}
//                         </span>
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
//           disabled={status === "Balapan" || !pesertaList.length}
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
//   baseSpeed: number;
//   phase: number;
//   waveAmp: number;
//   waveFreq: number;
// };

// const MAX_FULL_FLIP_ITEMS = 120;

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

// function smoothStep(edge0: number, edge1: number, x: number): number {
//   if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
//   const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
//   return t * t * (3 - 2 * t);
// }

// export default function TrackRaceArena({
//   pesertaList,
//   prizeName = "Honda CBR250RR",
//   forcedWinnerId = null,
//   forcedWinnerName,
//   onRaceFinished,
// }: Props) {
//   const [displayOrder, setDisplayOrder] = useState<number[]>([]);
//   const [surgeLanes, setSurgeLanes] = useState<Record<number, boolean>>({});
//   const [winner, setWinner] = useState<PesertaItem | null>(null);
//   const [status, setStatus] = useState<"Siap Start" | "Balapan" | "Selesai">(
//     "Siap Start",
//   );
//   const [leader, setLeader] = useState("-");
//   const [leaderProgress, setLeaderProgress] = useState(0);

//   const raf = useRef<number | null>(null);
//   const raceSeqRef = useRef(0);
//   const reportedRaceSeqRef = useRef(0);
//   const forcedLockedAt95Ref = useRef(false);
//   const surgeTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>(
//     {},
//   );

//   const listContainerRef = useRef<HTMLDivElement | null>(null);
//   const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const prevTopsRef = useRef<number[]>([]);
//   const prevSlotByLaneRef = useRef<Record<number, number>>({});
//   const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const barRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

//   const hasForcedConfig = Boolean(forcedWinnerId != null || forcedWinnerName);
//   const isLargePool = pesertaList.length > MAX_FULL_FLIP_ITEMS;

//   useEffect(
//     () => () => {
//       if (raf.current) cancelAnimationFrame(raf.current);
//       Object.values(surgeTimersRef.current).forEach(clearTimeout);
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

//   // Saat balapan selesai, pastikan container Live Track kembali ke posisi paling atas (#1)
//   useEffect(() => {
//     if (status === "Selesai" && listContainerRef.current) {
//       listContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
//     }
//   }, [status]);

//   function resetVisualPositions(count: number) {
//     prevTopsRef.current = [];
//     prevSlotByLaneRef.current = {};
//     forcedLockedAt95Ref.current = false;
//     setSurgeLanes({});
//     for (let i = 0; i < count; i++) {
//       const bar = barRefs.current[i];
//       const pill = pillRefs.current[i];
//       const row = rowRefs.current[i];
//       if (bar) {
//         bar.style.transform = "scaleX(0)";
//         bar.style.opacity = "0.92";
//       }
//       if (pill) {
//         pill.style.transform = "translate3d(0px, -50%, 0)";
//       }
//       if (row) {
//         row.style.transition = "none";
//         row.style.transform = "translate3d(0, 0, 0)";
//       }
//     }
//   }

//   // Sinkronkan urutan awal saat seluruh pesertaList dimuat
//   useEffect(() => {
//     if (!pesertaList.length || status === "Balapan") return;
//     const initial = pesertaList.map((_, i) => i);
//     setDisplayOrder(initial);
//     requestAnimationFrame(() => resetVisualPositions(pesertaList.length));
//   }, [pesertaList, status]);

//   // FLIP animation untuk seluruh peserta yang ada (di-guard viewport jika jumlahnya sangat besar)
//   useEffect(() => {
//     if (!displayOrder.length) return;
//     const prevTops = prevTopsRef.current;
//     const prevSlots = prevSlotByLaneRef.current;
//     const nextTops: number[] = [];
//     const nextSlots: Record<number, number> = {};
//     const newlyClimbed: number[] = [];
//     const viewHeight =
//       typeof window !== "undefined" ? window.innerHeight : 900;

//     displayOrder.forEach((laneIdx, slotPos) => {
//       nextSlots[laneIdx] = slotPos;
//       const oldSlot = prevSlots[laneIdx];
//       if (
//         status === "Balapan" &&
//         typeof oldSlot === "number" &&
//         slotPos < oldSlot
//       ) {
//         newlyClimbed.push(laneIdx);
//       }

//       const el = rowRefs.current[slotPos];
//       if (!el) return;
//       const rect = el.getBoundingClientRect();
//       nextTops[laneIdx] = rect.top;

//       const inViewport = rect.bottom >= -120 && rect.top <= viewHeight + 120;
//       if (isLargePool && !inViewport) return;

//       const oldTop = prevTops[laneIdx];
//       if (typeof oldTop === "number" && oldTop !== rect.top) {
//         const deltaY = oldTop - rect.top;
//         if (Math.abs(deltaY) < 1800) {
//           el.style.transition = "none";
//           el.style.transform = `translate3d(0, ${deltaY.toFixed(1)}px, 0)`;
//           requestAnimationFrame(() => {
//             el.style.transition =
//               "transform 650ms cubic-bezier(0.16, 1, 0.3, 1)";
//             el.style.transform = "translate3d(0, 0, 0)";
//           });
//         }
//       }
//     });

//     prevTopsRef.current = nextTops;
//     prevSlotByLaneRef.current = nextSlots;

//     if (newlyClimbed.length) {
//       const cappedClimbs = newlyClimbed.slice(0, 12);
//       setSurgeLanes((curr) => {
//         const copy = { ...curr };
//         cappedClimbs.forEach((laneIdx) => {
//           copy[laneIdx] = true;
//           if (surgeTimersRef.current[laneIdx]) {
//             clearTimeout(surgeTimersRef.current[laneIdx]);
//           }
//           surgeTimersRef.current[laneIdx] = setTimeout(() => {
//             setSurgeLanes((prev) => {
//               const next = { ...prev };
//               delete next[laneIdx];
//               return next;
//             });
//           }, 520);
//         });
//         return copy;
//       });
//     }
//   }, [displayOrder, status, isLargePool]);

//   function shuffle() {
//     if (status === "Balapan" || !pesertaList.length) return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     const indices = pesertaList.map((_, i) => i);
//     for (let i = indices.length - 1; i > 0; i--) {
//       const j = Math.floor(Math.random() * (i + 1));
//       [indices[i], indices[j]] = [indices[j], indices[i]];
//     }
//     setDisplayOrder(indices);
//     setWinner(null);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Siap Start");
//     requestAnimationFrame(() => resetVisualPositions(pesertaList.length));
//   }

//   function race() {
//     if (!pesertaList.length || status === "Balapan") return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     raceSeqRef.current += 1;
//     forcedLockedAt95Ref.current = false;

//     const forcedTarget = hasForcedConfig
//       ? findForcedParticipant(pesertaList, forcedWinnerId, forcedWinnerName)
//       : undefined;

//     const forcedLaneIndex = forcedTarget
//       ? pesertaList.findIndex(
//           (p) => Number(p.id) === Number(forcedTarget.id),
//         )
//       : -1;
//     const leadLaneIndex = forcedLaneIndex >= 0 ? forcedLaneIndex : 0;

//     const configs: LaneConfig[] = pesertaList.map((p) => ({
//       peserta: p,
//       baseSpeed: 0.78 + Math.random() * 0.16,
//       phase: Math.random() * Math.PI * 2,
//       waveAmp: 4.5 + Math.random() * 4.5,
//       waveFreq: 0.0022 + Math.random() * 0.0016,
//     }));

//     const initialOrder =
//       displayOrder.length === configs.length
//         ? [...displayOrder]
//         : configs.map((_, i) => i);
//     setDisplayOrder(initialOrder);
//     resetVisualPositions(configs.length);
//     setLeader("-");
//     setLeaderProgress(0);
//     setStatus("Balapan");
//     setWinner(null);

//     const start = performance.now();
//     const duration = 10500;
//     let lastUiUpdate = 0;
//     let lastReorder = 0;
//     const prevProgress = configs.map(() => 0);
//     const smoothedScores = configs.map((_, i) => 100 - (i % 100));

//     const tick = (now: number) => {
//       const elapsed = now - start;
//       const t = Math.min(1, elapsed / duration);
//       const eased = 1 - Math.pow(1 - t, 1.25);

//       const progresses: number[] = [];
//       const rankScores: number[] = [];

//       for (let i = 0; i < configs.length; i++) {
//         const cfg = configs[i];
//         const isLeadLane = Boolean(forcedTarget) && i === leadLaneIndex;

//         const wave =
//           (Math.sin(elapsed * cfg.waveFreq + cfg.phase) * 0.7 +
//             Math.sin(elapsed * cfg.waveFreq * 0.55 + cfg.phase * 1.7) * 0.3) *
//           cfg.waveAmp *
//           (1 - smoothStep(0.88, 1, t));

//         let progress = Math.min(
//           100,
//           Math.max(0, eased * 100 * cfg.baseSpeed + wave * 0.16),
//         );

//         if (isLeadLane) {
//           const pullToFinish = smoothStep(0.68, 0.96, t);
//           progress = progress * (1 - pullToFinish) + 100 * pullToFinish;
//           if (t >= 0.95) {
//             progress = Math.max(progress, 95 + ((t - 0.95) / 0.05) * 5);
//           }
//           if (t >= 1) progress = 100;
//         } else if (t >= 1) {
//           progress = Math.min(97.5, Math.max(prevProgress[i], progress));
//         }

//         progress = Math.max(prevProgress[i], progress);
//         prevProgress[i] = progress;
//         progresses[i] = progress;

//         const targetScore = isLeadLane
//           ? progress + wave * 0.9 + smoothStep(0.68, 0.96, t) * 45
//           : progress + wave * 0.9;

//         smoothedScores[i] += (targetScore - smoothedScores[i]) * 0.08;
//         rankScores[i] = smoothedScores[i];

//         const bar = barRefs.current[i];
//         const pill = pillRefs.current[i];
//         const track = trackRefs.current[i];

//         if (bar) {
//           bar.style.transform = `scaleX(${progress / 100})`;
//           bar.style.opacity = isLeadLane && t >= 0.85 ? "1" : "0.92";
//         }

//         if (pill && track) {
//           const maxX = Math.max(0, track.clientWidth - pill.offsetWidth);
//           const x = t >= 1 && isLeadLane ? maxX : (progress / 100) * maxX;
//           pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
//         }
//       }

//       if (Boolean(forcedTarget) && (progresses[leadLaneIndex] ?? 0) >= 95) {
//         forcedLockedAt95Ref.current = true;
//       }

//       const reorderInterval = forcedLockedAt95Ref.current
//         ? 180
//         : t < 0.95
//           ? 700
//           : 320;

//       if (now - lastReorder >= reorderInterval || t >= 1) {
//         lastReorder = now;

//         setDisplayOrder((curr) => {
//           const base =
//             curr.length === configs.length ? [...curr] : initialOrder;

//           if (t >= 1) {
//             const rest = base.filter((idx) => idx !== leadLaneIndex);
//             return [leadLaneIndex, ...rest];
//           }

//           if (forcedLockedAt95Ref.current && forcedTarget) {
//             const rest = base.filter((idx) => idx !== leadLaneIndex);
//             return [leadLaneIndex, ...rest];
//           }

//           const next = [...base];
//           let swaps = 0;
//           const maxSwaps = isLargePool ? 8 : 2;
//           for (let pos = 0; pos < next.length - 1 && swaps < maxSwaps; pos++) {
//             const a = next[pos];
//             const b = next[pos + 1];
//             if (rankScores[b] - rankScores[a] > 2.2) {
//               next[pos] = b;
//               next[pos + 1] = a;
//               swaps += 1;
//             }
//           }
//           return next;
//         });
//       }

//       if (now - lastUiUpdate >= 90 || t >= 1) {
//         lastUiUpdate = now;
//         const leaderIdx =
//           (forcedLockedAt95Ref.current || t >= 1) && forcedTarget
//             ? leadLaneIndex
//             : rankScores.reduce(
//                 (bestIdx, val, idx) =>
//                   val > rankScores[bestIdx] ? idx : bestIdx,
//                 0,
//               );
//         setLeader(
//           t >= 1
//             ? (forcedTarget?.nama ?? configs[leadLaneIndex]?.peserta.nama ?? "-")
//             : forcedLockedAt95Ref.current && forcedTarget
//               ? forcedTarget.nama
//               : configs[leaderIdx]?.peserta.nama ?? "-",
//         );
//         setLeaderProgress(
//           t >= 1 ? 100 : Math.round(progresses[leaderIdx] ?? 0),
//         );
//       }

//       if (t < 1) {
//         raf.current = requestAnimationFrame(tick);
//       } else {
//         for (let i = 0; i < configs.length; i++) {
//           const isLead = i === leadLaneIndex;
//           const bar = barRefs.current[i];
//           const pill = pillRefs.current[i];
//           const track = trackRefs.current[i];
//           const pct = isLead ? 100 : Math.min(97.5, progresses[i]);

//           if (bar) {
//             bar.style.transform = `scaleX(${pct / 100})`;
//             bar.style.opacity = isLead ? "1" : "0.85";
//           }
//           if (pill && track) {
//             const maxX = Math.max(0, track.clientWidth - pill.offsetWidth);
//             const x = isLead ? maxX : (pct / 100) * maxX;
//             pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
//           }
//         }

//         const finalWinner =
//           forcedTarget ?? configs[leadLaneIndex]?.peserta ?? pesertaList[0];

//         setWinner(finalWinner);
//         setLeader(finalWinner.nama);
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
//             Seluruh peserta ({pesertaList.length.toLocaleString("id-ID")})
//             melesat menuju garis finis memperebutkan{" "}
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
//             Acak Semua Peserta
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

//         {!pesertaList.length ? (
//           <div className="my-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-zinc-400">
//             Belum ada peserta aktif untuk memulai balapan.
//           </div>
//         ) : (
//           <div
//             ref={listContainerRef}
//             className="my-5 max-h-[640px] space-y-2.5 overflow-y-auto pr-1"
//           >
//             {displayOrder.map((laneIdx, slotPos) => {
//               const p = pesertaList[laneIdx];
//               if (!p) return null;
//               const isWinner =
//                 status === "Selesai" &&
//                 (winner?.id === p.id || slotPos === 0);
//               const isSurging = Boolean(surgeLanes[laneIdx]);
//               const displayName =
//                 status === "Selesai" && slotPos === 0 && winner
//                   ? winner.nama
//                   : p.nama;
//               return (
//                 <div
//                   key={p.id}
//                   ref={(el) => {
//                     rowRefs.current[slotPos] = el;
//                   }}
//                   className={`relative h-[56px] overflow-hidden rounded-xl border bg-[#0f0f12] p-2 ${
//                     isWinner
//                       ? "border-amber-400 shadow-[0_0_18px_rgba(245,158,11,.25)]"
//                       : isSurging
//                         ? "border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,.15)]"
//                         : "border-white/10"
//                   }`}
//                 >
//                   <div className="flex h-full items-center gap-2">
//                     <b className="tabular w-12 shrink-0 border-r border-white/10 pr-2 text-center font-mono text-sm font-bold text-amber-400">
//                       #{slotPos + 1}
//                     </b>
//                     <div
//                       ref={(el) => {
//                         trackRefs.current[laneIdx] = el;
//                       }}
//                       className="relative h-full flex-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(90deg,#17171b_0,#17171b_20px,#1b1b20_20px,#1b1b20_40px)]"
//                     >
//                       <div
//                         ref={(el) => {
//                           barRefs.current[laneIdx] = el;
//                         }}
//                         className="absolute inset-0 origin-left bg-gradient-to-r from-red-950 to-red-600/80"
//                         style={{
//                           transform: "scaleX(0)",
//                           willChange: "transform, opacity",
//                         }}
//                       />
//                       <div
//                         ref={(el) => {
//                           pillRefs.current[laneIdx] = el;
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
//                         <span className="inline-block max-w-40 truncate">
//                           {displayName}
//                         </span>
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
//           disabled={status === "Balapan" || !pesertaList.length}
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
  waveAmp: number;
  waveFreq: number;
};

const MAX_FULL_FLIP_ITEMS = 120;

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

function smoothStep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export default function TrackRaceArena({
  pesertaList,
  prizeName = "Honda CBR250RR",
  forcedWinnerId = null,
  forcedWinnerName,
  onRaceFinished,
}: Props) {
  const [displayOrder, setDisplayOrder] = useState<number[]>([]);
  const [surgeLanes, setSurgeLanes] = useState<Record<number, boolean>>({});
  const [winner, setWinner] = useState<PesertaItem | null>(null);
  const [status, setStatus] = useState<"Siap Start" | "Balapan" | "Selesai">(
    "Siap Start",
  );
  const [leader, setLeader] = useState("-");
  const [leaderProgress, setLeaderProgress] = useState(0);

  const raf = useRef<number | null>(null);
  const raceSeqRef = useRef(0);
  const reportedRaceSeqRef = useRef(0);
  const forcedLockedAt95Ref = useRef(false);
  const surgeTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>(
    {},
  );

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prevTopsRef = useRef<number[]>([]);
  const prevSlotByLaneRef = useRef<Record<number, number>>({});
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

  const hasForcedConfig = Boolean(
    forcedWinnerId != null || (forcedWinnerName && forcedWinnerName.trim()),
  );
  const isLargePool = pesertaList.length > MAX_FULL_FLIP_ITEMS;

  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      Object.values(surgeTimersRef.current).forEach(clearTimeout);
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

  useEffect(() => {
    if (status === "Selesai" && listContainerRef.current) {
      listContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [status]);

  function resetVisualPositions(count: number) {
    prevTopsRef.current = [];
    prevSlotByLaneRef.current = {};
    forcedLockedAt95Ref.current = false;
    setSurgeLanes({});
    for (let i = 0; i < count; i++) {
      const bar = barRefs.current[i];
      const pill = pillRefs.current[i];
      const row = rowRefs.current[i];
      if (bar) {
        bar.style.transform = "scaleX(0)";
        bar.style.opacity = "0.92";
      }
      if (pill) {
        pill.style.transform = "translate3d(0px, -50%, 0)";
      }
      if (row) {
        row.style.transition = "none";
        row.style.transform = "translate3d(0, 0, 0)";
      }
    }
  }

  useEffect(() => {
    if (!pesertaList.length || status === "Balapan") return;
    const initial = pesertaList.map((_, i) => i);
    setDisplayOrder(initial);
    requestAnimationFrame(() => resetVisualPositions(pesertaList.length));
  }, [pesertaList, status]);

  useEffect(() => {
    if (!displayOrder.length) return;
    const prevTops = prevTopsRef.current;
    const prevSlots = prevSlotByLaneRef.current;
    const nextTops: number[] = [];
    const nextSlots: Record<number, number> = {};
    const newlyClimbed: number[] = [];
    const viewHeight =
      typeof window !== "undefined" ? window.innerHeight : 900;

    displayOrder.forEach((laneIdx, slotPos) => {
      nextSlots[laneIdx] = slotPos;
      const oldSlot = prevSlots[laneIdx];
      if (
        status === "Balapan" &&
        typeof oldSlot === "number" &&
        slotPos < oldSlot
      ) {
        newlyClimbed.push(laneIdx);
      }

      const el = rowRefs.current[slotPos];
      if (!el) return;
      const rect = el.getBoundingClientRect();
      nextTops[laneIdx] = rect.top;

      const inViewport = rect.bottom >= -120 && rect.top <= viewHeight + 120;
      if (isLargePool && !inViewport) return;

      const oldTop = prevTops[laneIdx];
      if (typeof oldTop === "number" && oldTop !== rect.top) {
        const deltaY = oldTop - rect.top;
        if (Math.abs(deltaY) < 1800) {
          el.style.transition = "none";
          el.style.transform = `translate3d(0, ${deltaY.toFixed(1)}px, 0)`;
          requestAnimationFrame(() => {
            el.style.transition =
              "transform 650ms cubic-bezier(0.16, 1, 0.3, 1)";
            el.style.transform = "translate3d(0, 0, 0)";
          });
        }
      }
    });

    prevTopsRef.current = nextTops;
    prevSlotByLaneRef.current = nextSlots;

    if (newlyClimbed.length) {
      const cappedClimbs = newlyClimbed.slice(0, 12);
      setSurgeLanes((curr) => {
        const copy = { ...curr };
        cappedClimbs.forEach((laneIdx) => {
          copy[laneIdx] = true;
          if (surgeTimersRef.current[laneIdx]) {
            clearTimeout(surgeTimersRef.current[laneIdx]);
          }
          surgeTimersRef.current[laneIdx] = setTimeout(() => {
            setSurgeLanes((prev) => {
              const next = { ...prev };
              delete next[laneIdx];
              return next;
            });
          }, 520);
        });
        return copy;
      });
    }
  }, [displayOrder, status, isLargePool]);

  function shuffle() {
    if (status === "Balapan" || !pesertaList.length) return;
    if (raf.current) cancelAnimationFrame(raf.current);
    const indices = pesertaList.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setDisplayOrder(indices);
    setWinner(null);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Siap Start");
    requestAnimationFrame(() => resetVisualPositions(pesertaList.length));
  }

  function race() {
    if (!pesertaList.length || status === "Balapan") return;
    if (raf.current) cancelAnimationFrame(raf.current);
    raceSeqRef.current += 1;
    forcedLockedAt95Ref.current = false;

    const forcedTarget = hasForcedConfig
      ? findForcedParticipant(pesertaList, forcedWinnerId, forcedWinnerName)
      : undefined;
    const isForcedMode = Boolean(forcedTarget);

    const forcedLaneIndex = forcedTarget
      ? pesertaList.findIndex(
          (p) => Number(p.id) === Number(forcedTarget.id),
        )
      : -1;
    const randomLaneIndex = Math.floor(Math.random() * pesertaList.length);
    const leadLaneIndex =
      isForcedMode && forcedLaneIndex >= 0
        ? forcedLaneIndex
        : randomLaneIndex;

    const configs: LaneConfig[] = pesertaList.map((p) => ({
      peserta: p,
      baseSpeed: 0.78 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      waveAmp: 4.5 + Math.random() * 4.5,
      waveFreq: 0.0022 + Math.random() * 0.0016,
    }));

    const initialOrder =
      displayOrder.length === configs.length
        ? [...displayOrder]
        : configs.map((_, i) => i);
    setDisplayOrder(initialOrder);
    resetVisualPositions(configs.length);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Balapan");
    setWinner(null);

    const start = performance.now();
    const duration = 10500;
    let lastUiUpdate = 0;
    let lastReorder = 0;
    const prevProgress = configs.map(() => 0);
    const smoothedScores = configs.map((_, i) => 100 - (i % 100));

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 1.25);

      const progresses: number[] = [];
      const rankScores: number[] = [];

      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const isLeadLane = i === leadLaneIndex;

        const wave =
          (Math.sin(elapsed * cfg.waveFreq + cfg.phase) * 0.7 +
            Math.sin(elapsed * cfg.waveFreq * 0.55 + cfg.phase * 1.7) * 0.3) *
          cfg.waveAmp *
          (1 - smoothStep(0.88, 1, t));

        let progress = Math.min(
          100,
          Math.max(0, eased * 100 * cfg.baseSpeed + wave * 0.16),
        );

        if (isForcedMode && isLeadLane) {
          const pullToFinish = smoothStep(0.68, 0.96, t);
          progress = progress * (1 - pullToFinish) + 100 * pullToFinish;
          if (t >= 0.95) {
            progress = Math.max(progress, 95 + ((t - 0.95) / 0.05) * 5);
          }
          if (t >= 1) progress = 100;
        } else if (!isForcedMode && isLeadLane) {
          const pullRandom = smoothStep(0.78, 1, t);
          progress = progress * (1 - pullRandom) + 100 * pullRandom;
          if (t >= 1) progress = 100;
        } else if (t >= 1) {
          progress = Math.min(97.5, Math.max(prevProgress[i], progress));
        }

        progress = Math.max(prevProgress[i], progress);
        prevProgress[i] = progress;
        progresses[i] = progress;

        const targetScore = isLeadLane
          ? progress +
            wave * 0.9 +
            (isForcedMode
              ? smoothStep(0.68, 0.96, t) * 45
              : smoothStep(0.82, 1, t) * 35)
          : progress + wave * 0.9;

        smoothedScores[i] += (targetScore - smoothedScores[i]) * 0.08;
        rankScores[i] = smoothedScores[i];

        const bar = barRefs.current[i];
        const pill = pillRefs.current[i];
        const track = trackRefs.current[i];

        if (bar) {
          bar.style.transform = `scaleX(${progress / 100})`;
          bar.style.opacity = isLeadLane && t >= 0.85 ? "1" : "0.92";
        }

        if (pill && track) {
          const maxX = Math.max(0, track.clientWidth - pill.offsetWidth);
          const x = t >= 1 && isLeadLane ? maxX : (progress / 100) * maxX;
          pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
        }
      }

      if (isForcedMode && (progresses[leadLaneIndex] ?? 0) >= 95) {
        forcedLockedAt95Ref.current = true;
      }

      const reorderInterval = forcedLockedAt95Ref.current
        ? 180
        : t < 0.95
          ? 700
          : 320;

      if (now - lastReorder >= reorderInterval || t >= 1) {
        lastReorder = now;

        setDisplayOrder((curr) => {
          const base =
            curr.length === configs.length ? [...curr] : initialOrder;

          if (t >= 1) {
            const rest = base.filter((idx) => idx !== leadLaneIndex);
            return [leadLaneIndex, ...rest];
          }

          if (forcedLockedAt95Ref.current && isForcedMode) {
            const rest = base.filter((idx) => idx !== leadLaneIndex);
            return [leadLaneIndex, ...rest];
          }

          const next = [...base];
          let swaps = 0;
          const maxSwaps = isLargePool ? 8 : 2;
          for (let pos = 0; pos < next.length - 1 && swaps < maxSwaps; pos++) {
            const a = next[pos];
            const b = next[pos + 1];
            if (rankScores[b] - rankScores[a] > 2.2) {
              next[pos] = b;
              next[pos + 1] = a;
              swaps += 1;
            }
          }
          return next;
        });
      }

      if (now - lastUiUpdate >= 90 || t >= 1) {
        lastUiUpdate = now;
        const leaderIdx =
          t >= 1 || (forcedLockedAt95Ref.current && isForcedMode)
            ? leadLaneIndex
            : rankScores.reduce(
                (bestIdx, val, idx) =>
                  val > rankScores[bestIdx] ? idx : bestIdx,
                0,
              );
        setLeader(configs[leaderIdx]?.peserta.nama ?? "-");
        setLeaderProgress(
          t >= 1 ? 100 : Math.round(progresses[leaderIdx] ?? 0),
        );
      }

      if (t < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        for (let i = 0; i < configs.length; i++) {
          const isLead = i === leadLaneIndex;
          const bar = barRefs.current[i];
          const pill = pillRefs.current[i];
          const track = trackRefs.current[i];
          const pct = isLead ? 100 : Math.min(97.5, progresses[i]);

          if (bar) {
            bar.style.transform = `scaleX(${pct / 100})`;
            bar.style.opacity = isLead ? "1" : "0.85";
          }
          if (pill && track) {
            const maxX = Math.max(0, track.clientWidth - pill.offsetWidth);
            const x = isLead ? maxX : (pct / 100) * maxX;
            pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
          }
        }

        const finalWinner =
          forcedTarget ?? configs[leadLaneIndex]?.peserta ?? pesertaList[0];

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
            Seluruh peserta ({pesertaList.length.toLocaleString("id-ID")})
            melesat menuju garis finis memperebutkan{" "}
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
            Acak Semua Peserta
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

        {!pesertaList.length ? (
          <div className="my-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-zinc-400">
            Belum ada peserta aktif untuk memulai balapan.
          </div>
        ) : (
          <div
            ref={listContainerRef}
            className="my-5 max-h-[640px] space-y-2.5 overflow-y-auto pr-1"
          >
            {displayOrder.map((laneIdx, slotPos) => {
              const p = pesertaList[laneIdx];
              if (!p) return null;
              const isWinner = status === "Selesai" && winner?.id === p.id;
              const isSurging = Boolean(surgeLanes[laneIdx]);
              return (
                <div
                  key={p.id}
                  ref={(el) => {
                    rowRefs.current[slotPos] = el;
                  }}
                  className={`relative h-[56px] overflow-hidden rounded-xl border bg-[#0f0f12] p-2 ${
                    isWinner
                      ? "border-amber-400 shadow-[0_0_18px_rgba(245,158,11,.25)]"
                      : isSurging
                        ? "border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,.15)]"
                        : "border-white/10"
                  }`}
                >
                  <div className="flex h-full items-center gap-2">
                    <b className="tabular w-12 shrink-0 border-r border-white/10 pr-2 text-center font-mono text-sm font-bold text-amber-400">
                      #{slotPos + 1}
                    </b>
                    <div
                      ref={(el) => {
                        trackRefs.current[laneIdx] = el;
                      }}
                      className="relative h-full flex-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(90deg,#17171b_0,#17171b_20px,#1b1b20_20px,#1b1b20_40px)]"
                    >
                      <div
                        ref={(el) => {
                          barRefs.current[laneIdx] = el;
                        }}
                        className="absolute inset-0 origin-left bg-gradient-to-r from-red-950 to-red-600/80"
                        style={{
                          transform: "scaleX(0)",
                          willChange: "transform, opacity",
                        }}
                      />
                      <div
                        ref={(el) => {
                          pillRefs.current[laneIdx] = el;
                        }}
                        className={`absolute top-1/2 left-0 z-10 flex items-center gap-2 rounded-full bg-[#0d0d10] px-3 py-1.5 text-xs font-bold text-white uppercase shadow-xl ${
                          isWinner
                            ? "border border-amber-400 shadow-[0_0_16px_rgba(245,158,11,.55)]"
                            : "border border-red-500/60"
                        }`}
                        style={{
                          transform: "translate3d(0px, -50%, 0)",
                          willChange: "transform",
                        }}
                      >
                        <i className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
                        <span className="inline-block max-w-40 truncate">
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
          disabled={status === "Balapan" || !pesertaList.length}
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

