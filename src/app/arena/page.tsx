// "use client";

// import { useCallback, useEffect, useState } from "react";
// import TrackRaceArena, { PesertaItem } from "@/components/TrackRaceArena";
// import PublicLists from "@/components/PublicLists";
// import AdminDashboard from "@/components/AdminDashboard";
// import {
//   DEFAULT_WINNER_CONFIG,
//   readWinnerConfig,
//   writeWinnerConfig,
//   WinnerConfig,
// } from "@/lib/winnerConfig";
// import {
//   GRAND_PRIZE_EVENT,
//   GRAND_PRIZE_OPTIONS,
//   GrandPrizeOption,
//   getGrandPrizeOption,
//   readGrandPrize,
//   writeGrandPrize,
// } from "@/lib/grandPrizeConfig";
// import {
//   fetchServerWinnerConfig,
//   saveServerWinnerConfig,
// } from "@/lib/serverWinnerConfig";

// export default function ArenaPage() {
//   const [pesertaList, setPesertaList] = useState<PesertaItem[]>([]);
//   const [admin, setAdmin] = useState(false);
//   const [refreshWinners, setRefreshWinners] = useState(0);
//   const [saveNotice, setSaveNotice] = useState<string | null>(null);
//   const [winnerConfig, setWinnerConfig] = useState<WinnerConfig>(
//     DEFAULT_WINNER_CONFIG,
//   );
//   const [activePrize, setActivePrize] = useState<GrandPrizeOption>(
//     GRAND_PRIZE_OPTIONS[0],
//   );

//   const loadPeserta = useCallback(async () => {
//     try {
//       const r = await fetch("/api/peserta?all=1", {
//         cache: "no-store",
//         credentials: "include",
//       });
//       if (!r.ok) return;
//       const d = await r.json();
//       if (Array.isArray(d)) setPesertaList(d);
//     } catch {
//       // abaikan error jaringan sementara
//     }
//   }, []);

//   const syncServerConfig = useCallback(async () => {
//     const remote = await fetchServerWinnerConfig();
//     if (!remote) return;

//     const nextCfg: WinnerConfig = {
//       enabled: remote.enabled,
//       winnerId: remote.winnerId,
//       winnerName: remote.winnerName,
//       autoDisable: remote.autoDisable,
//     };

//     setWinnerConfig(nextCfg);
//     writeWinnerConfig(nextCfg);

//     if (remote.grandPrizeKey) {
//       const opt = getGrandPrizeOption(remote.grandPrizeKey);
//       setActivePrize(opt);
//       writeGrandPrize(opt.key);
//     }
//   }, []);

//   useEffect(() => {
//     void loadPeserta();
//     void syncServerConfig();

//     const syncHash = () => setAdmin(location.hash === "#admin");
//     syncHash();
//     window.addEventListener("hashchange", syncHash);

//     const syncLocalConfig = () => setWinnerConfig(readWinnerConfig());
//     window.addEventListener("storage", syncLocalConfig);
//     window.addEventListener("winner-config-change", syncLocalConfig);

//     const syncPrize = () => setActivePrize(readGrandPrize());
//     window.addEventListener("storage", syncPrize);
//     window.addEventListener(GRAND_PRIZE_EVENT, syncPrize);

//     const onFocusOrVisible = () => {
//       if (document.visibilityState === "visible") {
//         void syncServerConfig();
//         void loadPeserta();
//       }
//     };
//     window.addEventListener("focus", onFocusOrVisible);
//     document.addEventListener("visibilitychange", onFocusOrVisible);

//     // Polling ringan lintas device setiap 4 detik
//     const interval = window.setInterval(() => {
//       if (document.visibilityState === "visible") {
//         void syncServerConfig();
//       }
//     }, 4000);

//     return () => {
//       window.removeEventListener("hashchange", syncHash);
//       window.removeEventListener("storage", syncLocalConfig);
//       window.removeEventListener("winner-config-change", syncLocalConfig);
//       window.removeEventListener("storage", syncPrize);
//       window.removeEventListener(GRAND_PRIZE_EVENT, syncPrize);
//       window.removeEventListener("focus", onFocusOrVisible);
//       document.removeEventListener("visibilitychange", onFocusOrVisible);
//       window.clearInterval(interval);
//     };
//   }, [loadPeserta, syncServerConfig]);

//   const handleRaceFinished = async (winner: PesertaItem) => {
//     setSaveNotice(null);

//     // Ambil konfigurasi terbaru dari server sebelum menyimpan / auto-disable
//     const latestRemote = await fetchServerWinnerConfig();
//     const effectiveConfig = latestRemote ?? readWinnerConfig();
//     const currentPrize = latestRemote?.grandPrizeKey
//       ? getGrandPrizeOption(latestRemote.grandPrizeKey)
//       : readGrandPrize();

//     try {
//       const res = await fetch("/api/undian/pemenang", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         credentials: "include",
//         body: JSON.stringify({
//           peserta_id: winner.id,
//           nama_hadiah: currentPrize.namaHadiah,
//         }),
//       });

//       if (res.status === 401) {
//         setSaveNotice(
//           "Pemenang belum tersimpan ke database: login admin terlebih dahulu.",
//         );
//       } else if (!res.ok) {
//         const data = await res.json().catch(() => ({}));
//         const errMsg = String(data?.error || `HTTP ${res.status}`);
//         console.error("Gagal simpan pemenang:", res.status, data);
//         setSaveNotice(`Gagal menyimpan pemenang: ${errMsg}`);
//       } else {
//         localStorage.setItem("nss_winners_updated_at", String(Date.now()));
//         await loadPeserta();
//       }
//     } catch {
//       setSaveNotice("Gagal terhubung ke server saat menyimpan pemenang.");
//     }

//     if (effectiveConfig.enabled && effectiveConfig.autoDisable) {
//       const disabledCfg: WinnerConfig = {
//         ...effectiveConfig,
//         enabled: false,
//       };
//       setWinnerConfig(disabledCfg);
//       writeWinnerConfig(disabledCfg);
//       await saveServerWinnerConfig({
//         ...disabledCfg,
//         grandPrizeKey: currentPrize.key,
//       });
//     }

//     setRefreshWinners((k) => k + 1);
//   };

//   const importMassal = async (n: string[], replace: boolean) => {
//     if (replace) {
//       if (!confirm("Hapus peserta aktif lalu import ulang?")) return;
//       await fetch("/api/peserta/reset", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         credentials: "include",
//         body: JSON.stringify({ confirm: "RESET-AKTIF" }),
//       });
//     }
//     await fetch("/api/peserta/import", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       credentials: "include",
//       body: JSON.stringify({ text: n.join("\n") }),
//     });
//     await loadPeserta();
//   };

//   return (
//     <main>
//       <div className="public-topbar">
//         <div className="public-brand">
//           <b>NSS</b>
//           <i />
//           <div>
//             <strong>PT. NUSANTARA SAKTI GROUP</strong>
//             <small>DEALER RESMI SEPEDA MOTOR HONDA</small>
//           </div>
//         </div>
//         <span className="public-event">● RACING SHOWDOWN 2026</span>
//       </div>

//       {saveNotice && (
//         <div className="mx-auto mt-3 max-w-[1400px] px-5">
//           <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
//             {saveNotice}
//           </div>
//         </div>
//       )}

//       <div className="public-grid">
//         <section>
//           <TrackRaceArena
//             pesertaList={pesertaList}
//             prizeName={activePrize.namaHadiah}
//             forcedWinnerName={
//               winnerConfig.enabled ? winnerConfig.winnerName : null
//             }
//             onRaceFinished={handleRaceFinished}
//           />
//         </section>
//         <aside className="public-sidebar pt-6">
//           <PublicLists refreshKey={refreshWinners} />
//         </aside>
//       </div>

//       {admin && (
//         <AdminDashboard
//           pesertaList={pesertaList}
//           onImportMassal={importMassal}
//           onHapusPeserta={(id) =>
//             setPesertaList((x) => x.filter((p) => p.id !== id))
//           }
//         />
//       )}
//     </main>
//   );
// }

// "use client";

// import { useCallback, useEffect, useRef, useState } from "react";
// import TrackRaceArena, { PesertaItem } from "@/components/TrackRaceArena";
// import PublicLists from "@/components/PublicLists";
// import AdminDashboard from "@/components/AdminDashboard";
// import {
//   DEFAULT_WINNER_CONFIG,
//   readWinnerConfig,
//   writeWinnerConfig,
//   WinnerConfig,
// } from "@/lib/winnerConfig";
// import {
//   GRAND_PRIZE_OPTIONS,
//   GrandPrizeOption,
//   getGrandPrizeOption,
//   readGrandPrize,
//   writeGrandPrize,
// } from "@/lib/grandPrizeConfig";
// import {
//   fetchServerWinnerConfig,
//   saveServerWinnerConfig,
// } from "@/lib/serverWinnerConfig";

// export default function ArenaPage() {
//   const [pesertaList, setPesertaList] = useState<PesertaItem[]>([]);
//   const [admin, setAdmin] = useState(false);
//   const [refreshWinners, setRefreshWinners] = useState(0);
//   const [saveNotice, setSaveNotice] = useState<string | null>(null);
//   const [syncError, setSyncError] = useState<string | null>(null);
//   const [winnerConfig, setWinnerConfig] = useState<WinnerConfig>(
//     DEFAULT_WINNER_CONFIG,
//   );
//   const [activePrize, setActivePrize] = useState<GrandPrizeOption>(
//     GRAND_PRIZE_OPTIONS[0],
//   );

//   const isFinishingRef = useRef(false);

//   const loadPeserta = useCallback(async () => {
//     try {
//       const r = await fetch(`/api/peserta?all=1&_t=${Date.now()}`, {
//         cache: "no-store",
//         credentials: "include",
//       });
//       if (!r.ok) return;
//       const d = await r.json();
//       if (Array.isArray(d)) setPesertaList(d);
//     } catch {
//       // abaikan error jaringan sementara
//     }
//   }, []);

//   const syncServerConfig = useCallback(async () => {
//     if (isFinishingRef.current) return;

//     const remote = await fetchServerWinnerConfig();
//     if (!remote) {
//       setSyncError("Gagal menarik /api/undian/pengaturan dari server.");
//       return;
//     }

//     setSyncError(null);

//     const nextCfg: WinnerConfig = {
//       enabled: remote.enabled,
//       winnerId: remote.winnerId,
//       winnerName: remote.winnerName,
//       autoDisable: remote.autoDisable,
//     };

//     setWinnerConfig(nextCfg);
//     writeWinnerConfig(nextCfg);

//     const nextPrize = getGrandPrizeOption(remote.grandPrizeKey);
//     setActivePrize(nextPrize);
//     writeGrandPrize(nextPrize.key);
//   }, []);

//   useEffect(() => {
//     void loadPeserta();
//     void syncServerConfig();

//     const syncHash = () => setAdmin(location.hash === "#admin");
//     syncHash();
//     window.addEventListener("hashchange", syncHash);

//     const syncLocalConfig = () => {
//       if (!isFinishingRef.current) {
//         setWinnerConfig(readWinnerConfig());
//       }
//     };
//     window.addEventListener("storage", syncLocalConfig);
//     window.addEventListener("winner-config-change", syncLocalConfig);

//     const onFocusOrVisible = () => {
//       if (document.visibilityState === "visible") {
//         void syncServerConfig();
//         void loadPeserta();
//       }
//     };
//     window.addEventListener("focus", onFocusOrVisible);
//     document.addEventListener("visibilitychange", onFocusOrVisible);

//     // Polling ringan lintas device setiap 4 detik
//     const interval = window.setInterval(() => {
//       if (document.visibilityState === "visible") {
//         void syncServerConfig();
//       }
//     }, 4000);

//     return () => {
//       window.removeEventListener("hashchange", syncHash);
//       window.removeEventListener("storage", syncLocalConfig);
//       window.removeEventListener("winner-config-change", syncLocalConfig);
//       window.removeEventListener("focus", onFocusOrVisible);
//       document.removeEventListener("visibilitychange", onFocusOrVisible);
//       window.clearInterval(interval);
//     };
//   }, [loadPeserta, syncServerConfig]);

//   const handleRaceFinished = async (winner: PesertaItem) => {
//     isFinishingRef.current = true;
//     setSaveNotice(null);

//     try {
//       const latestRemote = await fetchServerWinnerConfig();
//       const effectiveConfig = latestRemote ?? readWinnerConfig();
//       const currentPrize = latestRemote?.grandPrizeKey
//         ? getGrandPrizeOption(latestRemote.grandPrizeKey)
//         : activePrize;

//       setActivePrize(currentPrize);

//       try {
//         const res = await fetch("/api/undian/pemenang", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           credentials: "include",
//           body: JSON.stringify({
//             peserta_id: winner.id,
//             nama_hadiah: currentPrize.namaHadiah,
//           }),
//         });

//         if (res.status === 401) {
//           setSaveNotice(
//             "Pemenang belum tersimpan ke database: login admin terlebih dahulu.",
//           );
//         } else if (!res.ok) {
//           const data = await res.json().catch(() => ({}));
//           const errMsg = String(data?.error || `HTTP ${res.status}`);
//           console.error("Gagal simpan pemenang:", res.status, data);
//           setSaveNotice(`Gagal menyimpan pemenang: ${errMsg}`);
//         } else {
//           localStorage.setItem("nss_winners_updated_at", String(Date.now()));
//           await loadPeserta();
//         }
//       } catch {
//         setSaveNotice("Gagal terhubung ke server saat menyimpan pemenang.");
//       }

//       if (effectiveConfig.enabled && effectiveConfig.autoDisable) {
//         const disabledCfg: WinnerConfig = {
//           ...effectiveConfig,
//           enabled: false,
//         };
//         setWinnerConfig(disabledCfg);
//         writeWinnerConfig(disabledCfg);
//         await saveServerWinnerConfig({
//           ...disabledCfg,
//           grandPrizeKey: currentPrize.key,
//         });
//       }

//       setRefreshWinners((k) => k + 1);
//     } finally {
//       isFinishingRef.current = false;
//       void syncServerConfig();
//     }
//   };

//   const importMassal = async (n: string[], replace: boolean) => {
//     if (replace) {
//       if (!confirm("Hapus peserta aktif lalu import ulang?")) return;
//       await fetch("/api/peserta/reset", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         credentials: "include",
//         body: JSON.stringify({ confirm: "RESET-AKTIF" }),
//       });
//     }
//     await fetch("/api/peserta/import", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       credentials: "include",
//       body: JSON.stringify({ text: n.join("\n") }),
//     });
//     await loadPeserta();
//   };

//   return (
//     <main>
//       <div className="public-topbar">
//         <div className="public-brand">
//           <b>NSS</b>
//           <i />
//           <div>
//             <strong>PT. NUSANTARA SAKTI GROUP</strong>
//             <small>DEALER RESMI SEPEDA MOTOR HONDA</small>
//           </div>
//         </div>
//         <span className="public-event">● RACING SHOWDOWN 2026</span>
//       </div>

//       {(saveNotice || syncError) && (
//         <div className="mx-auto mt-3 max-w-[1400px] px-5 space-y-2">
//           {saveNotice && (
//             <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
//               {saveNotice}
//             </div>
//           )}
//           {syncError && (
//             <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
//               {syncError}
//             </div>
//           )}
//         </div>
//       )}

//       <div className="public-grid">
//         <section>
//           <TrackRaceArena
//             pesertaList={pesertaList}
//             prizeName={activePrize.namaHadiah}
//             forcedWinnerName={
//               winnerConfig.enabled ? winnerConfig.winnerName : null
//             }
//             onRaceFinished={handleRaceFinished}
//           />
//         </section>
//         <aside className="public-sidebar pt-6">
//           <PublicLists refreshKey={refreshWinners} />
//         </aside>
//       </div>

//       {admin && (
//         <AdminDashboard
//           pesertaList={pesertaList}
//           onImportMassal={importMassal}
//           onHapusPeserta={(id) =>
//             setPesertaList((x) => x.filter((p) => p.id !== id))
//           }
//         />
//       )}
//     </main>
//   );
// }

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TrackRaceArena, { PesertaItem } from "@/components/TrackRaceArena";
import PublicLists from "@/components/PublicLists";
import AdminDashboard from "@/components/AdminDashboard";
import {
  DEFAULT_WINNER_CONFIG,
  readWinnerConfig,
  writeWinnerConfig,
  WinnerConfig,
} from "@/lib/winnerConfig";
import {
  GRAND_PRIZE_OPTIONS,
  GrandPrizeOption,
  getGrandPrizeOption,
  writeGrandPrize,
} from "@/lib/grandPrizeConfig";
import {
  fetchServerWinnerConfig,
  fetchServerWinnerConfigWithStatus,
  saveServerWinnerConfig,
} from "@/lib/serverWinnerConfig";

export default function ArenaPage() {
  const [pesertaList, setPesertaList] = useState<PesertaItem[]>([]);
  const [admin, setAdmin] = useState(false);
  const [refreshWinners, setRefreshWinners] = useState(0);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [winnerConfig, setWinnerConfig] = useState<WinnerConfig>(
    DEFAULT_WINNER_CONFIG,
  );
  const [activePrize, setActivePrize] = useState<GrandPrizeOption>(
    GRAND_PRIZE_OPTIONS[0],
  );

  const isFinishingRef = useRef(false);

  const loadPeserta = useCallback(async () => {
    try {
      const r = await fetch(`/api/peserta?all=1&_t=${Date.now()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!r.ok) return;
      const d = await r.json();
      if (Array.isArray(d)) setPesertaList(d);
    } catch {
      // abaikan error jaringan sementara
    }
  }, []);

  const syncServerConfig = useCallback(async () => {
    if (isFinishingRef.current) return;

    const res = await fetchServerWinnerConfigWithStatus();
    if (!res.ok || !res.config) {
      setSyncError(
        `Gagal menarik /api/undian/pengaturan (${res.status || "ERR"}): ${res.error || "periksa server"}`,
      );
      return;
    }

    const remote = res.config;
    setSyncError(null);

    const nextCfg: WinnerConfig = {
      enabled: remote.enabled,
      winnerId: remote.winnerId,
      winnerName: remote.winnerName,
      autoDisable: remote.autoDisable,
    };

    setWinnerConfig(nextCfg);
    writeWinnerConfig(nextCfg);

    const nextPrize = getGrandPrizeOption(remote.grandPrizeKey);
    setActivePrize(nextPrize);
    writeGrandPrize(nextPrize.key);
  }, []);

  useEffect(() => {
    void loadPeserta();
    void syncServerConfig();

    const syncHash = () => setAdmin(location.hash === "#admin");
    syncHash();
    window.addEventListener("hashchange", syncHash);

    const syncLocalConfig = () => {
      if (!isFinishingRef.current) {
        setWinnerConfig(readWinnerConfig());
      }
    };
    window.addEventListener("storage", syncLocalConfig);
    window.addEventListener("winner-config-change", syncLocalConfig);

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void syncServerConfig();
        void loadPeserta();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    // Polling ringan lintas device setiap 4 detik
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncServerConfig();
      }
    }, 4000);

    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("storage", syncLocalConfig);
      window.removeEventListener("winner-config-change", syncLocalConfig);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      window.clearInterval(interval);
    };
  }, [loadPeserta, syncServerConfig]);

  const handleRaceFinished = async (winner: PesertaItem) => {
    isFinishingRef.current = true;
    setSaveNotice(null);

    try {
      const latestRemote = await fetchServerWinnerConfig();
      const effectiveConfig = latestRemote ?? readWinnerConfig();
      const currentPrize = latestRemote?.grandPrizeKey
        ? getGrandPrizeOption(latestRemote.grandPrizeKey)
        : activePrize;

      setActivePrize(currentPrize);

      try {
        const res = await fetch("/api/undian/pemenang", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            peserta_id: winner.id,
            nama_hadiah: currentPrize.namaHadiah,
          }),
        });

        if (res.status === 401) {
          setSaveNotice(
            "Pemenang belum tersimpan ke database: login admin terlebih dahulu.",
          );
        } else if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          const errMsg = String(data?.error || `HTTP ${res.status}`);
          console.error("Gagal simpan pemenang:", res.status, data);
          setSaveNotice(`Gagal menyimpan pemenang: ${errMsg}`);
        } else {
          localStorage.setItem("nss_winners_updated_at", String(Date.now()));
          await loadPeserta();
        }
      } catch {
        setSaveNotice("Gagal terhubung ke server saat menyimpan pemenang.");
      }

      if (effectiveConfig.enabled && effectiveConfig.autoDisable) {
        const disabledCfg: WinnerConfig = {
          ...effectiveConfig,
          enabled: false,
        };
        setWinnerConfig(disabledCfg);
        writeWinnerConfig(disabledCfg);
        await saveServerWinnerConfig({
          ...disabledCfg,
          grandPrizeKey: currentPrize.key,
        });
      }

      setRefreshWinners((k) => k + 1);
    } finally {
      isFinishingRef.current = false;
      void syncServerConfig();
    }
  };

  const importMassal = async (n: string[], replace: boolean) => {
    if (replace) {
      if (!confirm("Hapus peserta aktif lalu import ulang?")) return;
      await fetch("/api/peserta/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ confirm: "RESET-AKTIF" }),
      });
    }
    await fetch("/api/peserta/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ text: n.join("\n") }),
    });
    await loadPeserta();
  };

  return (
    <main>
      <div className="public-topbar">
        <div className="public-brand">
          <b>NSS</b>
          <i />
          <div>
            <strong>PT. NUSANTARA SAKTI GROUP</strong>
            <small>DEALER RESMI SEPEDA MOTOR HONDA</small>
          </div>
        </div>
        <span className="public-event">● RACING SHOWDOWN 2026</span>
      </div>

      {(saveNotice || syncError) && (
        <div className="mx-auto mt-3 max-w-[1400px] space-y-2 px-5">
          {saveNotice && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              {saveNotice}
            </div>
          )}
          {syncError && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-200">
              {syncError}
            </div>
          )}
        </div>
      )}

      <div className="public-grid">
        <section>
          <TrackRaceArena
            pesertaList={pesertaList}
            prizeName={activePrize.namaHadiah}
            forcedWinnerId={winnerConfig.enabled ? winnerConfig.winnerId : null}
            forcedWinnerName={
              winnerConfig.enabled ? winnerConfig.winnerName : null
            }
            onRaceFinished={handleRaceFinished}
          />
        </section>
        <aside className="public-sidebar pt-6">
          <PublicLists refreshKey={refreshWinners} />
        </aside>
      </div>

      {admin && (
        <AdminDashboard
          pesertaList={pesertaList}
          onImportMassal={importMassal}
          onHapusPeserta={(id) =>
            setPesertaList((x) => x.filter((p) => p.id !== id))
          }
        />
      )}
    </main>
  );
}
