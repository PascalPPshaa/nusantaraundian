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
//   forcedWinnerName?: string | null;
//   onRaceFinished?: (winner: PesertaItem) => void;
// }

// type LaneConfig = {
//   peserta: PesertaItem;
//   speed: number;
//   phase: number;
// };

// function buildFinalists(list: PesertaItem[], forced?: string | null) {
//   if (!list.length) return [];
//   const shuffled = [...list].sort(() => Math.random() - 0.5);

//   if (forced) {
//     const target = list.find(
//       (p) => p.nama.trim().toLowerCase() === forced.trim().toLowerCase(),
//     );
//     if (target) {
//       const others = shuffled.filter((p) => p.id !== target.id).slice(0, 7);
//       return [...others, target].sort(() => Math.random() - 0.5);
//     }
//   }

//   return shuffled.slice(0, 8);
// }

// export default function TrackRaceArena({
//   pesertaList,
//   prizeName = "Honda CBR250RR",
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

//   const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const barRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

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

//   function shuffle() {
//     if (status === "Balapan") return;
//     if (raf.current) cancelAnimationFrame(raf.current);
//     const next = buildFinalists(pesertaList, forcedWinnerName);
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

//     const activeFinalists = forcedWinnerName
//       ? buildFinalists(
//           pesertaList.length ? pesertaList : finalists,
//           forcedWinnerName,
//         )
//       : finalists;

//     if (forcedWinnerName) setFinalists(activeFinalists);

//     const configs: LaneConfig[] = activeFinalists.map((p, i) => {
//       const isForced =
//         Boolean(forcedWinnerName) &&
//         p.nama.trim().toLowerCase() === forcedWinnerName!.trim().toLowerCase();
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
  speed: number;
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

function buildFinalists(
  list: PesertaItem[],
  forcedId?: number | null,
  forcedName?: string | null,
) {
  if (!list.length) return [];
  const shuffled = [...list].sort(() => Math.random() - 0.5);
  const target = findForcedParticipant(list, forcedId, forcedName);

  if (target) {
    const others = shuffled
      .filter((p) => Number(p.id) !== Number(target.id))
      .slice(0, 7);
    return [...others, target].sort(() => Math.random() - 0.5);
  }

  return shuffled.slice(0, 8);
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
  const lastForcedKeyRef = useRef<string>("");

  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillRefs = useRef<(HTMLDivElement | null)[]>([]);

  const hasForcedConfig = Boolean(forcedWinnerId != null || forcedWinnerName);
  const matchedTarget = hasForcedConfig
    ? findForcedParticipant(pesertaList, forcedWinnerId, forcedWinnerName)
    : undefined;
  const forcedMissing =
    hasForcedConfig && pesertaList.length > 0 && !matchedTarget;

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

  function resetVisualPositions(count: number) {
    for (let i = 0; i < count; i++) {
      const bar = barRefs.current[i];
      const pill = pillRefs.current[i];
      if (bar) bar.style.transform = "scaleX(0)";
      if (pill) pill.style.transform = "translate3d(0px, -50%, 0)";
    }
  }

  // Sinkronkan ulang finalis jika admin mengaktifkan/mengganti pemenang pilihan saat Siap Start
  useEffect(() => {
    if (!pesertaList.length || status === "Balapan") return;
    const key = `${forcedWinnerId ?? ""}|${normalizeName(forcedWinnerName || "")}`;
    if (!hasForcedConfig) {
      lastForcedKeyRef.current = "";
      return;
    }
    if (lastForcedKeyRef.current === key) return;
    lastForcedKeyRef.current = key;

    const next = buildFinalists(pesertaList, forcedWinnerId, forcedWinnerName);
    setFinalists(next);
    setWinner(null);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Siap Start");
    requestAnimationFrame(() => resetVisualPositions(next.length));
  }, [
    pesertaList,
    forcedWinnerId,
    forcedWinnerName,
    hasForcedConfig,
    status,
  ]);

  function shuffle() {
    if (status === "Balapan") return;
    if (raf.current) cancelAnimationFrame(raf.current);
    const next = buildFinalists(pesertaList, forcedWinnerId, forcedWinnerName);
    setFinalists(next);
    setWinner(null);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Siap Start");
    requestAnimationFrame(() => resetVisualPositions(next.length));
  }

  function race() {
    if (!finalists.length || status === "Balapan") return;
    if (raf.current) cancelAnimationFrame(raf.current);
    raceSeqRef.current += 1;

    const pool = pesertaList.length ? pesertaList : finalists;
    const target = findForcedParticipant(
      pool,
      forcedWinnerId,
      forcedWinnerName,
    );

    const activeFinalists = hasForcedConfig
      ? buildFinalists(pool, forcedWinnerId, forcedWinnerName)
      : finalists;

    if (hasForcedConfig) setFinalists(activeFinalists);

    const configs: LaneConfig[] = activeFinalists.map((p, i) => {
      const isForced = target ? Number(p.id) === Number(target.id) : false;
      return {
        peserta: p,
        speed: isForced ? 1.0 : 0.8 + Math.random() * 0.14,
        phase: i * 1.65,
      };
    });

    resetVisualPositions(configs.length);
    setLeader("-");
    setLeaderProgress(0);
    setStatus("Balapan");
    setWinner(null);

    const start = performance.now();
    const duration = 8500;
    let lastUiUpdate = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 1.35);

      let topProgress = -1;
      let topName = "-";

      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const wobble = Math.sin(elapsed / 280 + cfg.phase) * 1.6 * (1 - t);
        const progress = Math.min(
          100,
          Math.max(0, eased * 100 * cfg.speed + wobble),
        );

        const bar = barRefs.current[i];
        const pill = pillRefs.current[i];
        const track = trackRefs.current[i];

        if (bar) {
          bar.style.transform = `scaleX(${progress / 100})`;
        }

        if (pill && track) {
          const maxX = Math.max(0, track.clientWidth - pill.offsetWidth - 4);
          const x = (progress / 100) * maxX;
          pill.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;
        }

        if (progress > topProgress) {
          topProgress = progress;
          topName = cfg.peserta.nama;
        }
      }

      if (now - lastUiUpdate >= 80 || t >= 1) {
        lastUiUpdate = now;
        setLeader(topName);
        setLeaderProgress(t >= 1 ? 100 : Math.round(topProgress));
      }

      if (t < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        const juara = configs.reduce((best, cur) =>
          cur.speed > best.speed ? cur : best,
        );
        setWinner(juara.peserta);
        setLeader(juara.peserta.nama);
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

        {forcedMissing && (
          <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            Pemenang pilihan (
            <strong>{forcedWinnerName || `#${forcedWinnerId}`}</strong>) tidak
            ditemukan pada daftar peserta aktif saat ini.
          </div>
        )}

        {!finalists.length ? (
          <div className="my-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-zinc-400">
            Klik <strong className="text-white">Acak 8 Finalis</strong>, lalu
            mulai balapan.
          </div>
        ) : (
          <div className="my-5 space-y-2.5">
            {finalists.map((p, i) => {
              const isWinner = winner?.id === p.id;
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
                          transform: "scaleX(0)",
                          willChange: "transform",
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
                          willChange: "transform",
                        }}
                      >
                        <i className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
                        <span className="max-w-40 truncate">{p.nama}</span>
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
