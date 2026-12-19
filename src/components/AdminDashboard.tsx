// "use client";

// import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// import { useRouter } from "next/navigation";
// import { readWinnerConfig, writeWinnerConfig } from "@/lib/winnerConfig";
// import {
//   fetchServerWinnerConfig,
//   saveServerWinnerConfig,
// } from "@/lib/serverWinnerConfig";
// import { readGrandPrize } from "@/lib/grandPrizeConfig";

// type P = { id: number; nama: string; no_faktur?: string; status?: string };
// type W = {
//   id: number;
//   nama_peserta: string;
//   nama_hadiah?: string;
//   tanggal_undi?: string;
// };

// interface Props {
//   pesertaList?: P[];
//   onImportMassal?: (
//     names: string[],
//     replaceAll: boolean,
//   ) => void | Promise<void>;
//   onHapusPeserta?: (id: number) => void | Promise<void>;
// }

// function extractRows(payload: unknown): P[] {
//   if (Array.isArray(payload)) return payload as P[];
//   if (payload && typeof payload === "object") {
//     const obj = payload as Record<string, unknown>;
//     if (Array.isArray(obj.data)) return obj.data as P[];
//     if (Array.isArray(obj.rows)) return obj.rows as P[];
//     if (Array.isArray(obj.items)) return obj.items as P[];
//   }
//   return [];
// }

// function dedupeById(rows: P[]): P[] {
//   const map = new Map<number, P>();
//   for (const row of rows) {
//     if (row && typeof row.id === "number") {
//       map.set(row.id, row);
//     }
//   }
//   return Array.from(map.values());
// }

// export default function AdminDashboard({
//   pesertaList: initialList,
//   onImportMassal,
//   onHapusPeserta,
// }: Props) {
//   const router = useRouter();
//   const [pesertaList, setPesertaList] = useState<P[]>(initialList || []);
//   const [winners, setWinners] = useState<W[]>([]);

//   const [riggedEnabled, setRiggedEnabled] = useState(false);
//   const [riggedQuery, setRiggedQuery] = useState("");
//   const [selectedWinnerId, setSelectedWinnerId] = useState<string>("");
//   const [autoDisable, setAutoDisable] = useState(true);
//   const [configLoaded, setConfigLoaded] = useState(false);
//   const [syncNotice, setSyncNotice] = useState("");

//   const [newName, setNewName] = useState("");
//   const [search, setSearch] = useState("");
//   const [text, setText] = useState("");
//   const [excel, setExcel] = useState<File | null>(null);
//   const [msg, setMsg] = useState("");
//   const [busy, setBusy] = useState(false);
//   const [loggingOut, setLoggingOut] = useState(false);
//   const [loadingPeserta, setLoadingPeserta] = useState(false);

//   const [page, setPage] = useState(1);
//   const perPage = 50;
//   const loadSeqRef = useRef(0);
//   const skipNextServerSaveRef = useRef(true);

//   useEffect(() => {
//     if (initialList) setPesertaList(initialList);
//   }, [initialList]);

//   useEffect(() => {
//     let active = true;

//     const localCfg = readWinnerConfig();
//     setRiggedEnabled(localCfg.enabled);
//     setAutoDisable(localCfg.autoDisable);
//     if (localCfg.winnerId) setSelectedWinnerId(String(localCfg.winnerId));

//     fetchServerWinnerConfig().then((remote) => {
//       if (!active) return;
//       if (remote) {
//         skipNextServerSaveRef.current = true;
//         setRiggedEnabled(remote.enabled);
//         setAutoDisable(remote.autoDisable);
//         if (remote.winnerId) setSelectedWinnerId(String(remote.winnerId));
//         writeWinnerConfig(remote);
//       }
//       setConfigLoaded(true);
//     });

//     const syncFromStorage = () => {
//       const cfg = readWinnerConfig();
//       skipNextServerSaveRef.current = true;
//       setRiggedEnabled(cfg.enabled);
//       setAutoDisable(cfg.autoDisable);
//       if (cfg.winnerId) setSelectedWinnerId(String(cfg.winnerId));
//     };

//     window.addEventListener("storage", syncFromStorage);
//     window.addEventListener("winner-config-change", syncFromStorage);

//     return () => {
//       active = false;
//       window.removeEventListener("storage", syncFromStorage);
//       window.removeEventListener("winner-config-change", syncFromStorage);
//     };
//   }, []);

//   const loadPeserta = useCallback(async (signal?: AbortSignal) => {
//     const seq = ++loadSeqRef.current;
//     setLoadingPeserta(true);
//     try {
//       const r = await fetch("/api/peserta?all=1", {
//         cache: "no-store",
//         signal,
//       });

//       if (r.ok) {
//         const d = await r.json().catch(() => null);
//         const rows = dedupeById(extractRows(d));
//         if (seq !== loadSeqRef.current) return;
//         if (rows.length > 0) {
//           setPesertaList(rows);
//           return;
//         }
//       }

//       // Fallback sekali saja jika endpoint belum mendukung ?all=1
//       const fallback = await fetch("/api/peserta?limit=5000", {
//         cache: "no-store",
//         signal,
//       });
//       if (!fallback.ok) return;
//       const fd = await fallback.json().catch(() => null);
//       if (seq !== loadSeqRef.current) return;
//       setPesertaList(dedupeById(extractRows(fd)));
//     } catch (err) {
//       if ((err as { name?: string })?.name === "AbortError") return;
//     } finally {
//       if (seq === loadSeqRef.current) {
//         setLoadingPeserta(false);
//       }
//     }
//   }, []);

//   const loadWinners = useCallback(async (signal?: AbortSignal) => {
//     try {
//       const r = await fetch("/api/undian/pemenang", {
//         cache: "no-store",
//         signal,
//       });
//       if (!r.ok) return;
//       const d = await r.json();
//       if (Array.isArray(d)) setWinners(d);
//     } catch (err) {
//       if ((err as { name?: string })?.name === "AbortError") return;
//     }
//   }, []);

//   useEffect(() => {
//     const controller = new AbortController();

//     if (!initialList) {
//       void Promise.all([
//         loadPeserta(controller.signal),
//         loadWinners(controller.signal),
//       ]);
//     } else {
//       void loadWinners(controller.signal);
//     }

//     const onStorage = (e: StorageEvent) => {
//       if (e.key === "nss_winners_updated_at") {
//         void loadWinners();
//         if (!initialList) void loadPeserta();
//       }
//     };
//     window.addEventListener("storage", onStorage);
//     return () => {
//       controller.abort();
//       window.removeEventListener("storage", onStorage);
//     };
//   }, [initialList, loadPeserta, loadWinners]);

//   const sortedPeserta = useMemo(() => {
//     return [...pesertaList].sort((a, b) =>
//       a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }),
//     );
//   }, [pesertaList]);

//   const filteredPeserta = useMemo(() => {
//     const q = search.trim().toLowerCase();
//     if (!q) return sortedPeserta;
//     return sortedPeserta.filter(
//       (p) =>
//         p.nama.toLowerCase().includes(q) ||
//         (p.no_faktur || "").toLowerCase().includes(q),
//     );
//   }, [sortedPeserta, search]);

//   const riggedOptions = useMemo(() => {
//     const q = riggedQuery.trim().toLowerCase();
//     if (!q) return sortedPeserta;
//     return sortedPeserta.filter(
//       (p) =>
//         p.nama.toLowerCase().includes(q) ||
//         (p.no_faktur || "").toLowerCase().includes(q),
//     );
//   }, [sortedPeserta, riggedQuery]);

//   useEffect(() => {
//     if (!selectedWinnerId && riggedOptions.length > 0) {
//       skipNextServerSaveRef.current = true;
//       setSelectedWinnerId(String(riggedOptions[0].id));
//     }
//   }, [riggedOptions, selectedWinnerId]);

//   useEffect(() => {
//     if (!configLoaded) return;

//     const selected = sortedPeserta.find(
//       (p) => String(p.id) === selectedWinnerId,
//     );
//     const nextCfg = {
//       enabled: riggedEnabled,
//       winnerId: selected
//         ? selected.id
//         : selectedWinnerId
//           ? Number(selectedWinnerId)
//           : null,
//       winnerName: selected ? selected.nama : null,
//       autoDisable,
//     };

//     writeWinnerConfig(nextCfg);

//     if (skipNextServerSaveRef.current) {
//       skipNextServerSaveRef.current = false;
//       return;
//     }

//     const activePrize = readGrandPrize();
//     void saveServerWinnerConfig({
//       ...nextCfg,
//       grandPrizeKey: activePrize.key,
//     }).then((res) => {
//       if (!res.ok && res.status === 401) {
//         setSyncNotice("Sesi admin belum terdeteksi di server (401).");
//       } else if (!res.ok) {
//         setSyncNotice("Gagal menyinkronkan pengaturan ke server.");
//       } else {
//         setSyncNotice("");
//       }
//     });
//   }, [
//     configLoaded,
//     riggedEnabled,
//     selectedWinnerId,
//     autoDisable,
//     sortedPeserta,
//   ]);

//   const totalPages = Math.max(1, Math.ceil(filteredPeserta.length / perPage));
//   useEffect(() => {
//     if (page > totalPages) setPage(totalPages);
//   }, [page, totalPages]);

//   const handleLogout = async () => {
//     if (loggingOut) return;
//     setLoggingOut(true);
//     try {
//       const endpoints = ["/api/auth/logout", "/api/admin/logout"];
//       for (const endpoint of endpoints) {
//         try {
//           const r = await fetch(endpoint, { method: "POST" });
//           if (r.ok || r.status === 401) break;
//         } catch {
//           // lanjut ke endpoint fallback
//         }
//       }
//     } finally {
//       router.replace("/admin/login");
//       router.refresh();
//       window.location.assign("/admin/login");
//     }
//   };

//   const addSingle = async () => {
//     const nama = newName.trim();
//     if (!nama || busy) return;
//     setBusy(true);
//     setMsg("");
//     try {
//       if (onImportMassal) {
//         await onImportMassal([nama], false);
//       } else {
//         const r = await fetch("/api/peserta/import", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({ text: nama }),
//         });
//         if (!r.ok) {
//           const d = await r.json().catch(() => ({}));
//           setMsg(d.error || "Gagal menambah peserta");
//           return;
//         }
//         await loadPeserta();
//       }
//       setNewName("");
//       setMsg(`Peserta "${nama}" ditambahkan.`);
//     } finally {
//       setBusy(false);
//     }
//   };

//   const importNames = async (replaceAll: boolean) => {
//     const names = text
//       .split(/[\n,]+/)
//       .map((x) => x.trim())
//       .filter(Boolean);
//     if (!names.length || busy) return;

//     setBusy(true);
//     setMsg("");
//     try {
//       if (onImportMassal) {
//         await onImportMassal(names, replaceAll);
//       } else {
//         if (replaceAll) {
//           if (!confirm("Hapus peserta aktif lalu import ulang?")) return;
//           await fetch("/api/peserta/reset", {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ confirm: "RESET-AKTIF" }),
//           });
//         }
//         await fetch("/api/peserta/import", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({ text: names.join("\n") }),
//         });
//         await loadPeserta();
//       }
//       setText("");
//       setPage(1);
//       setMsg(
//         replaceAll
//           ? `Daftar diganti dengan ${names.length} peserta.`
//           : `${names.length} peserta ditambahkan.`,
//       );
//     } finally {
//       setBusy(false);
//     }
//   };

//   const importExcel = async () => {
//     if (!excel || busy) {
//       setMsg("Pilih file Excel terlebih dahulu");
//       return;
//     }
//     setBusy(true);
//     setMsg("");
//     try {
//       const form = new FormData();
//       form.set("file", excel);
//       const r = await fetch("/api/peserta/import-excel", {
//         method: "POST",
//         body: form,
//       });
//       const d = await r.json().catch(() => ({}));
//       setMsg(
//         r.ok
//           ? `Excel masuk: ${d.inserted ?? 0} peserta`
//           : d.error || "Import gagal",
//       );
//       if (r.ok) {
//         setExcel(null);
//         await loadPeserta();
//       }
//     } finally {
//       setBusy(false);
//     }
//   };

//   const remove = async (id: number) => {
//     if (onHapusPeserta) {
//       await onHapusPeserta(id);
//       return;
//     }
//     await fetch(`/api/peserta/${id}`, { method: "DELETE" });
//     setPesertaList((list) => list.filter((x) => x.id !== id));
//   };

//   const resetDefault = async () => {
//     if (!confirm("Reset daftar peserta aktif ke default?")) return;
//     setBusy(true);
//     setMsg("");
//     try {
//       await fetch("/api/peserta/reset", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ confirm: "RESET-AKTIF" }),
//       });
//       await loadPeserta();
//       setPage(1);
//       setMsg("Daftar peserta direset.");
//     } finally {
//       setBusy(false);
//     }
//   };

//   const clearWinners = async () => {
//     if (!confirm("Hapus seluruh riwayat juara?")) return;
//     try {
//       const r = await fetch("/api/undian/pemenang", { method: "DELETE" });
//       if (r.ok) {
//         setWinners([]);
//         localStorage.setItem("nss_winners_updated_at", String(Date.now()));
//         if (!initialList) await loadPeserta();
//         setMsg("Riwayat juara dihapus dan status peserta kembali aktif.");
//       } else {
//         const d = await r.json().catch(() => ({}));
//         setMsg(d?.error || "Gagal menghapus riwayat juara.");
//       }
//     } catch {
//       setMsg("Gagal menghapus riwayat juara.");
//     }
//   };

//   return (
//     <section className="admin-shell">
//       <header className="admin-topbar">
//         <div className="admin-brand">
//           <b>NSS</b>
//           <span />
//           <div>
//             <strong>PT. NUSANTARA SAKTI GROUP</strong>
//             <small>DEALER RESMI SEPEDA MOTOR HONDA</small>
//           </div>
//         </div>
//         <span className="admin-event">● RACING SHOWDOWN 2026</span>
//       </header>

//       <div className="admin-heading">
//         <div>
//           <div className="admin-badges">
//             <span className="admin-amber">PANEL KONTROL KHUSUS</span>
//             <span className="admin-green">
//               ● Sinkron Aktif (Server &amp; Tab)
//             </span>
//           </div>
//           <h1>
//             DASHBOARD <em>ADMIN UNDIAN</em>
//           </h1>
//           <p>
//             Daftar terurut abjad (A–Z) otomatis &amp; dioptimalkan untuk 1.000+
//             peserta.
//           </p>
//         </div>

//         <div className="flex flex-wrap items-center gap-2.5">
//           <a
//             href="/arena"
//             target="_blank"
//             rel="noreferrer"
//             className="admin-outline"
//           >
//             Buka Layar User (Tab Baru) ↗
//           </a>
//           <button
//             type="button"
//             className="admin-danger-outline"
//             disabled={loggingOut}
//             onClick={handleLogout}
//           >
//             {loggingOut ? "Keluar..." : "Logout"}
//           </button>
//         </div>
//       </div>

//       <div className="admin-grid">
//         <div className="admin-left">
//           <div className="admin-card">
//             <div className="admin-card-title">
//               <div>
//                 <h2>PENGATURAN PEMENANG</h2>
//                 <p className="admin-muted">
//                   Atur apakah balapan berjalan acak atau pemenang pilihan
//                   melesat ke garis finis.
//                 </p>
//               </div>
//               <span className="admin-status">
//                 {riggedEnabled ? "ON (PILIHAN)" : "OFF (ACAK)"}
//               </span>
//             </div>

//             <div className="admin-control">
//               <div>
//                 <b>Aktifkan Pemenang Pilihan</b>
//                 <p>
//                   ON = Pemenang pilihan masuk lintasan &amp; menang | OFF = Acak
//                   murni
//                 </p>
//               </div>
//               <button
//                 type="button"
//                 role="switch"
//                 aria-checked={riggedEnabled}
//                 className={`admin-switch ${riggedEnabled ? "is-on" : ""}`}
//                 onClick={() => setRiggedEnabled((v) => !v)}
//               >
//                 <span />
//               </button>
//             </div>

//             <div className="admin-field-group">
//               <div className="admin-field-head">
//                 <label htmlFor="rigged-search">
//                   Pilih Pemenang Berikutnya:
//                 </label>
//                 <span>
//                   {pesertaList.length.toLocaleString("id-ID")} peserta
//                 </span>
//               </div>

//               <div className="admin-search-wrap">
//                 <input
//                   id="rigged-search"
//                   className="admin-input"
//                   value={riggedQuery}
//                   onChange={(e) => setRiggedQuery(e.target.value)}
//                   placeholder="Ketik nama atau no faktur untuk mencari pemenang..."
//                 />
//                 {riggedQuery && (
//                   <button
//                     type="button"
//                     className="admin-clear-btn"
//                     onClick={() => setRiggedQuery("")}
//                     aria-label="Hapus pencarian pemenang"
//                   >
//                     ×
//                   </button>
//                 )}
//               </div>

//               <select
//                 className="admin-select"
//                 value={selectedWinnerId}
//                 onChange={(e) => setSelectedWinnerId(e.target.value)}
//                 disabled={!riggedEnabled}
//               >
//                 {riggedOptions.map((p, idx) => {
//                   const fakturLabel = p.no_faktur?.trim() || `#${idx + 1}`;
//                   return (
//                     <option key={p.id} value={String(p.id)}>
//                       {fakturLabel} — {p.nama}
//                     </option>
//                   );
//                 })}
//               </select>
//             </div>

//             <label className="admin-checkbox-card">
//               <input
//                 type="checkbox"
//                 checked={autoDisable}
//                 onChange={(e) => setAutoDisable(e.target.checked)}
//               />
//               <div>
//                 <b>Otomatis matikan setelah 1x balapan</b>
//                 <p>
//                   Setelah pemenang pilihan keluar, toggle otomatis kembali ke{" "}
//                   <strong>OFF (Acak)</strong>.
//                 </p>
//               </div>
//             </label>

//             {syncNotice && <p className="admin-message">{syncNotice}</p>}
//           </div>

//           <div className="admin-card">
//             <h2>IMPORT MASSAL PESERTA</h2>
//             <p className="admin-muted">
//               Tempel banyak nama sekaligus (1 nama per baris atau dipisah koma).
//               Otomatis diurutkan A–Z.
//             </p>

//             <textarea
//               rows={6}
//               value={text}
//               onChange={(e) => setText(e.target.value)}
//               placeholder={"Contoh:\nAndi Wijaya\nBudi Santoso\nCitra Lestari"}
//               className="admin-textarea"
//             />

//             <div className="admin-actions">
//               <button
//                 type="button"
//                 className="admin-red"
//                 disabled={busy}
//                 onClick={() => importNames(false)}
//               >
//                 Tambah ke Daftar
//               </button>
//               <button
//                 type="button"
//                 className="admin-dark"
//                 disabled={busy}
//                 onClick={() => importNames(true)}
//               >
//                 Ganti Seluruh Daftar
//               </button>
//             </div>

//             <div className="admin-excel-row">
//               <label className="admin-file">
//                 <span>{excel ? excel.name : "Pilih Excel (.xlsx/.xls)"}</span>
//                 <input
//                   type="file"
//                   accept=".xlsx,.xls"
//                   onChange={(e) => setExcel(e.target.files?.[0] || null)}
//                 />
//               </label>
//               <button
//                 type="button"
//                 className="admin-dark"
//                 disabled={busy}
//                 onClick={importExcel}
//               >
//                 Import Excel
//               </button>
//             </div>

//             {msg && <p className="admin-message">{msg}</p>}
//           </div>

//           <div className="admin-card">
//             <div className="admin-card-title">
//               <h2>RIWAYAT JUARA</h2>
//               <button
//                 type="button"
//                 className="admin-danger-outline"
//                 onClick={clearWinners}
//               >
//                 Hapus Riwayat
//               </button>
//             </div>

//             {winners.length ? (
//               <div className="admin-winners">
//                 {winners.map((w) => (
//                   <div className="admin-winner-row" key={w.id}>
//                     <strong>🏆 {w.nama_peserta}</strong>
//                     <span>
//                       {w.tanggal_undi
//                         ? new Date(w.tanggal_undi)
//                             .toLocaleTimeString("id-ID", { hour12: false })
//                             .replaceAll(":", ".")
//                         : "--.--.--"}
//                     </span>
//                   </div>
//                 ))}
//               </div>
//             ) : (
//               <p className="admin-muted">Belum ada pemenang tercatat.</p>
//             )}
//           </div>
//         </div>

//         <div className="admin-card admin-management">
//           <div className="admin-card-title">
//             <div>
//               <h2>MANAJEMEN PESERTA</h2>
//               <p className="admin-muted">
//                 {loadingPeserta
//                   ? "Memuat seluruh data peserta..."
//                   : `Menampilkan ${perPage} data per halaman agar tetap ringan.`}
//               </p>
//             </div>
//             <span className="admin-count tabular">
//               {pesertaList.length.toLocaleString("id-ID")} Peserta
//             </span>
//           </div>

//           <div className="admin-add-row">
//             <input
//               className="admin-input"
//               value={newName}
//               onChange={(e) => setNewName(e.target.value)}
//               onKeyDown={(e) => e.key === "Enter" && addSingle()}
//               placeholder="Masukkan nama peserta baru..."
//             />
//             <button
//               type="button"
//               className="admin-red admin-add-btn"
//               disabled={busy}
//               onClick={addSingle}
//             >
//               + Tambah
//             </button>
//           </div>

//           <input
//             className="admin-input"
//             value={search}
//             onChange={(e) => {
//               setSearch(e.target.value);
//               setPage(1);
//             }}
//             placeholder="Cari nama atau no faktur di admin..."
//           />

//           <div className="admin-list">
//             {filteredPeserta
//               .slice((page - 1) * perPage, page * perPage)
//               .map((p, i) => (
//                 <div className="admin-row" key={p.id}>
//                   <b className="tabular">#{(page - 1) * perPage + i + 1}</b>
//                   <strong>{p.nama}</strong>
//                   <button
//                     type="button"
//                     className="admin-row-delete"
//                     onClick={() => remove(p.id)}
//                   >
//                     Hapus
//                   </button>
//                 </div>
//               ))}
//             {filteredPeserta.length === 0 && (
//               <p className="admin-empty">
//                 {loadingPeserta
//                   ? "Memuat data..."
//                   : "Tidak ada peserta ditemukan."}
//               </p>
//             )}
//           </div>

//           <footer className="admin-footer">
//             <span className="tabular">
//               Hal {page} / {totalPages} ({filteredPeserta.length} data)
//             </span>
//             <div className="admin-pager">
//               <button
//                 type="button"
//                 disabled={page <= 1}
//                 onClick={() => setPage((p) => Math.max(1, p - 1))}
//               >
//                 Prev
//               </button>
//               <button
//                 type="button"
//                 disabled={page >= totalPages}
//                 onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
//               >
//                 Next
//               </button>
//             </div>
//           </footer>

//           <div className="admin-bottom-meta">
//             <small className="admin-sync">Sinkron otomatis lintas-tab.</small>
//             <button
//               type="button"
//               className="admin-reset-link"
//               onClick={resetDefault}
//             >
//               Reset Default
//             </button>
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { readWinnerConfig, writeWinnerConfig } from "@/lib/winnerConfig";
import {
  fetchServerWinnerConfig,
  saveServerWinnerConfig,
} from "@/lib/serverWinnerConfig";
import {
  GRAND_PRIZE_OPTIONS,
  GrandPrizeKey,
  readGrandPrize,
  writeGrandPrize,
} from "@/lib/grandPrizeConfig";

type P = { id: number; nama: string; no_faktur?: string; status?: string };
type W = {
  id: number;
  nama_peserta: string;
  nama_hadiah?: string;
  tanggal_undi?: string;
};

interface Props {
  pesertaList?: P[];
  onImportMassal?: (
    names: string[],
    replaceAll: boolean,
  ) => void | Promise<void>;
  onHapusPeserta?: (id: number) => void | Promise<void>;
}

function extractRows(payload: unknown): P[] {
  if (Array.isArray(payload)) return payload as P[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as P[];
    if (Array.isArray(obj.rows)) return obj.rows as P[];
    if (Array.isArray(obj.items)) return obj.items as P[];
  }
  return [];
}

function dedupeById(rows: P[]): P[] {
  const map = new Map<number, P>();
  for (const row of rows) {
    if (row && typeof row.id === "number") {
      map.set(row.id, row);
    }
  }
  return Array.from(map.values());
}

export default function AdminDashboard({
  pesertaList: initialList,
  onImportMassal,
  onHapusPeserta,
}: Props) {
  const router = useRouter();
  const [pesertaList, setPesertaList] = useState<P[]>(initialList || []);
  const [winners, setWinners] = useState<W[]>([]);

  const [riggedEnabled, setRiggedEnabled] = useState(false);
  const [riggedQuery, setRiggedQuery] = useState("");
  const [selectedWinnerId, setSelectedWinnerId] = useState<string>("");
  const [autoDisable, setAutoDisable] = useState(true);
  const [grandPrizeKey, setGrandPrizeKey] =
    useState<GrandPrizeKey>("cbr250rr");
  const [configLoaded, setConfigLoaded] = useState(false);
  const [syncNotice, setSyncNotice] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);

  const [newName, setNewName] = useState("");
  const [search, setSearch] = useState("");
  const [text, setText] = useState("");
  const [excel, setExcel] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loadingPeserta, setLoadingPeserta] = useState(false);

  const [page, setPage] = useState(1);
  const perPage = 50;
  const loadSeqRef = useRef(0);

  useEffect(() => {
    if (initialList) setPesertaList(initialList);
  }, [initialList]);

  const sortedPeserta = useMemo(() => {
    return [...pesertaList].sort((a, b) =>
      a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }),
    );
  }, [pesertaList]);

  const persistConfigNow = useCallback(
    async (overrides?: {
      enabled?: boolean;
      winnerId?: string;
      autoDisable?: boolean;
      grandPrizeKey?: GrandPrizeKey;
    }) => {
      const nextEnabled = overrides?.enabled ?? riggedEnabled;
      const nextWinnerIdStr = overrides?.winnerId ?? selectedWinnerId;
      const nextAutoDisable = overrides?.autoDisable ?? autoDisable;
      const nextPrizeKey = overrides?.grandPrizeKey ?? grandPrizeKey;

      const selected = sortedPeserta.find(
        (p) => String(p.id) === nextWinnerIdStr,
      );
      const nextCfg = {
        enabled: nextEnabled,
        winnerId: selected
          ? selected.id
          : nextWinnerIdStr
            ? Number(nextWinnerIdStr)
            : null,
        winnerName: selected ? selected.nama : null,
        autoDisable: nextAutoDisable,
      };

      writeWinnerConfig(nextCfg);
      writeGrandPrize(nextPrizeKey);

      setSavingConfig(true);
      const res = await saveServerWinnerConfig({
        ...nextCfg,
        grandPrizeKey: nextPrizeKey,
      });
      setSavingConfig(false);

      if (!res.ok) {
        setSyncNotice(
          `Gagal simpan ke server (${res.status}): ${res.error || "cek sesi admin / DB"}`,
        );
      } else {
        const prizeLabel =
          GRAND_PRIZE_OPTIONS.find((o) => o.key === nextPrizeKey)?.namaHadiah ||
          nextPrizeKey;
        setSyncNotice(
          `Tersimpan ke DB (${nextEnabled ? `ON: ${nextCfg.winnerName || "-"}` : "OFF: ACAK"} · Hadiah: ${prizeLabel}).`,
        );
      }
    },
    [riggedEnabled, selectedWinnerId, autoDisable, grandPrizeKey, sortedPeserta],
  );

  useEffect(() => {
    let active = true;

    const localCfg = readWinnerConfig();
    const localPrize = readGrandPrize();
    setRiggedEnabled(localCfg.enabled);
    setAutoDisable(localCfg.autoDisable);
    setGrandPrizeKey(localPrize.key);
    if (localCfg.winnerId) setSelectedWinnerId(String(localCfg.winnerId));

    fetchServerWinnerConfig().then((remote) => {
      if (!active) return;
      if (remote) {
        setRiggedEnabled(remote.enabled);
        setAutoDisable(remote.autoDisable);
        if (remote.winnerId) setSelectedWinnerId(String(remote.winnerId));
        if (remote.grandPrizeKey) {
          setGrandPrizeKey(remote.grandPrizeKey);
          writeGrandPrize(remote.grandPrizeKey);
        }
        writeWinnerConfig(remote);
      }
      setConfigLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  const loadPeserta = useCallback(async (signal?: AbortSignal) => {
    const seq = ++loadSeqRef.current;
    setLoadingPeserta(true);
    try {
      const r = await fetch("/api/peserta?all=1", {
        cache: "no-store",
        signal,
      });

      if (r.ok) {
        const d = await r.json().catch(() => null);
        const rows = dedupeById(extractRows(d));
        if (seq !== loadSeqRef.current) return;
        if (rows.length > 0) {
          setPesertaList(rows);
          return;
        }
      }

      const fallback = await fetch("/api/peserta?limit=5000", {
        cache: "no-store",
        signal,
      });
      if (!fallback.ok) return;
      const fd = await fallback.json().catch(() => null);
      if (seq !== loadSeqRef.current) return;
      setPesertaList(dedupeById(extractRows(fd)));
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    } finally {
      if (seq === loadSeqRef.current) {
        setLoadingPeserta(false);
      }
    }
  }, []);

  const loadWinners = useCallback(async (signal?: AbortSignal) => {
    try {
      const r = await fetch("/api/undian/pemenang", {
        cache: "no-store",
        signal,
      });
      if (!r.ok) return;
      const d = await r.json();
      if (Array.isArray(d)) setWinners(d);
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    if (!initialList) {
      void Promise.all([
        loadPeserta(controller.signal),
        loadWinners(controller.signal),
      ]);
    } else {
      void loadWinners(controller.signal);
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === "nss_winners_updated_at") {
        void loadWinners();
        if (!initialList) void loadPeserta();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      controller.abort();
      window.removeEventListener("storage", onStorage);
    };
  }, [initialList, loadPeserta, loadWinners]);

  const filteredPeserta = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedPeserta;
    return sortedPeserta.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        (p.no_faktur || "").toLowerCase().includes(q),
    );
  }, [sortedPeserta, search]);

  const riggedOptions = useMemo(() => {
    const q = riggedQuery.trim().toLowerCase();
    if (!q) return sortedPeserta;
    return sortedPeserta.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        (p.no_faktur || "").toLowerCase().includes(q),
    );
  }, [sortedPeserta, riggedQuery]);

  useEffect(() => {
    if (!selectedWinnerId && riggedOptions.length > 0) {
      setSelectedWinnerId(String(riggedOptions[0].id));
    }
  }, [riggedOptions, selectedWinnerId]);

  const totalPages = Math.max(1, Math.ceil(filteredPeserta.length / perPage));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const endpoints = ["/api/auth/logout", "/api/admin/logout"];
      for (const endpoint of endpoints) {
        try {
          const r = await fetch(endpoint, { method: "POST" });
          if (r.ok || r.status === 401) break;
        } catch {
          // lanjut ke endpoint fallback
        }
      }
    } finally {
      router.replace("/admin/login");
      router.refresh();
      window.location.assign("/admin/login");
    }
  };

  const addSingle = async () => {
    const nama = newName.trim();
    if (!nama || busy) return;
    setBusy(true);
    setMsg("");
    try {
      if (onImportMassal) {
        await onImportMassal([nama], false);
      } else {
        const r = await fetch("/api/peserta/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: nama }),
        });
        if (!r.ok) {
          const d = await r.json().catch(() => ({}));
          setMsg(d.error || "Gagal menambah peserta");
          return;
        }
        await loadPeserta();
      }
      setNewName("");
      setMsg(`Peserta "${nama}" ditambahkan.`);
    } finally {
      setBusy(false);
    }
  };

  const importNames = async (replaceAll: boolean) => {
    const names = text
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!names.length || busy) return;

    setBusy(true);
    setMsg("");
    try {
      if (onImportMassal) {
        await onImportMassal(names, replaceAll);
      } else {
        if (replaceAll) {
          if (!confirm("Hapus peserta aktif lalu import ulang?")) return;
          await fetch("/api/peserta/reset", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ confirm: "RESET-AKTIF" }),
          });
        }
        await fetch("/api/peserta/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: names.join("\n") }),
        });
        await loadPeserta();
      }
      setText("");
      setPage(1);
      setMsg(
        replaceAll
          ? `Daftar diganti dengan ${names.length} peserta.`
          : `${names.length} peserta ditambahkan.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const importExcel = async () => {
    if (!excel || busy) {
      setMsg("Pilih file Excel terlebih dahulu");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const form = new FormData();
      form.set("file", excel);
      const r = await fetch("/api/peserta/import-excel", {
        method: "POST",
        body: form,
      });
      const d = await r.json().catch(() => ({}));
      setMsg(
        r.ok
          ? `Excel masuk: ${d.inserted ?? 0} peserta`
          : d.error || "Import gagal",
      );
      if (r.ok) {
        setExcel(null);
        await loadPeserta();
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (onHapusPeserta) {
      await onHapusPeserta(id);
      return;
    }
    await fetch(`/api/peserta/${id}`, { method: "DELETE" });
    setPesertaList((list) => list.filter((x) => x.id !== id));
  };

  const resetDefault = async () => {
    if (!confirm("Reset daftar peserta aktif ke default?")) return;
    setBusy(true);
    setMsg("");
    try {
      await fetch("/api/peserta/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "RESET-AKTIF" }),
      });
      await loadPeserta();
      setPage(1);
      setMsg("Daftar peserta direset.");
    } finally {
      setBusy(false);
    }
  };

  const clearWinners = async () => {
    if (!confirm("Hapus seluruh riwayat juara?")) return;
    try {
      const r = await fetch("/api/undian/pemenang", { method: "DELETE" });
      if (r.ok) {
        setWinners([]);
        localStorage.setItem("nss_winners_updated_at", String(Date.now()));
        if (!initialList) await loadPeserta();
        setMsg("Riwayat juara dihapus dan status peserta kembali aktif.");
      } else {
        const d = await r.json().catch(() => ({}));
        setMsg(d?.error || "Gagal menghapus riwayat juara.");
      }
    } catch {
      setMsg("Gagal menghapus riwayat juara.");
    }
  };

  return (
    <section className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-brand">
          <b>NSS</b>
          <span />
          <div>
            <strong>PT. NUSANTARA SAKTI GROUP</strong>
            <small>DEALER RESMI SEPEDA MOTOR HONDA</small>
          </div>
        </div>
        <span className="admin-event">● RACING SHOWDOWN 2026</span>
      </header>

      <div className="admin-heading">
        <div>
          <div className="admin-badges">
            <span className="admin-amber">PANEL KONTROL KHUSUS</span>
            <span className="admin-green">
              ● Sinkron Aktif (Server &amp; Tab)
            </span>
          </div>
          <h1>
            DASHBOARD <em>ADMIN UNDIAN</em>
          </h1>
          <p>
            Daftar terurut abjad (A–Z) otomatis &amp; dioptimalkan untuk 1.000+
            peserta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/arena"
            target="_blank"
            rel="noreferrer"
            className="admin-outline"
          >
            Buka Layar User (Tab Baru) ↗
          </a>
          <button
            type="button"
            className="admin-danger-outline"
            disabled={loggingOut}
            onClick={handleLogout}
          >
            {loggingOut ? "Keluar..." : "Logout"}
          </button>
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-left">
          <div className="admin-card">
            <div className="admin-card-title">
              <div>
                <h2>PENGATURAN PEMENANG</h2>
                <p className="admin-muted">
                  Atur apakah balapan berjalan acak atau pemenang pilihan
                  melesat ke garis finis.
                </p>
              </div>
              <span className="admin-status">
                {riggedEnabled ? "ON (PILIHAN)" : "OFF (ACAK)"}
              </span>
            </div>

            <div className="admin-control">
              <div>
                <b>Aktifkan Pemenang Pilihan</b>
                <p>
                  ON = Pemenang pilihan masuk lintasan &amp; menang | OFF = Acak
                  murni
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={riggedEnabled}
                className={`admin-switch ${riggedEnabled ? "is-on" : ""}`}
                onClick={() => {
                  const next = !riggedEnabled;
                  setRiggedEnabled(next);
                  if (configLoaded) void persistConfigNow({ enabled: next });
                }}
              >
                <span />
              </button>
            </div>

            <div className="admin-field-group">
              <label htmlFor="grand-prize-select">Grand Prize Aktif:</label>
              <select
                id="grand-prize-select"
                className="admin-select"
                value={grandPrizeKey}
                onChange={(e) => {
                  const nextPrize = e.target.value as GrandPrizeKey;
                  setGrandPrizeKey(nextPrize);
                  if (configLoaded)
                    void persistConfigNow({ grandPrizeKey: nextPrize });
                }}
              >
                {GRAND_PRIZE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.namaHadiah}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-field-group">
              <div className="admin-field-head">
                <label htmlFor="rigged-search">
                  Pilih Pemenang Berikutnya:
                </label>
                <span>
                  {pesertaList.length.toLocaleString("id-ID")} peserta
                </span>
              </div>

              <div className="admin-search-wrap">
                <input
                  id="rigged-search"
                  className="admin-input"
                  value={riggedQuery}
                  onChange={(e) => setRiggedQuery(e.target.value)}
                  placeholder="Ketik nama atau no faktur untuk mencari pemenang..."
                />
                {riggedQuery && (
                  <button
                    type="button"
                    className="admin-clear-btn"
                    onClick={() => setRiggedQuery("")}
                    aria-label="Hapus pencarian pemenang"
                  >
                    ×
                  </button>
                )}
              </div>

              <select
                className="admin-select"
                value={selectedWinnerId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedWinnerId(nextId);
                  if (configLoaded) void persistConfigNow({ winnerId: nextId });
                }}
                disabled={!riggedEnabled}
              >
                {riggedOptions.map((p, idx) => {
                  const fakturLabel = p.no_faktur?.trim() || `#${idx + 1}`;
                  return (
                    <option key={p.id} value={String(p.id)}>
                      {fakturLabel} — {p.nama}
                    </option>
                  );
                })}
              </select>
            </div>

            <label className="admin-checkbox-card">
              <input
                type="checkbox"
                checked={autoDisable}
                onChange={(e) => {
                  const nextAuto = e.target.checked;
                  setAutoDisable(nextAuto);
                  if (configLoaded)
                    void persistConfigNow({ autoDisable: nextAuto });
                }}
              />
              <div>
                <b>Otomatis matikan setelah 1x balapan</b>
                <p>
                  Setelah pemenang pilihan keluar, toggle otomatis kembali ke{" "}
                  <strong>OFF (Acak)</strong>.
                </p>
              </div>
            </label>

            <div className="admin-actions mt-3">
              <button
                type="button"
                className="admin-red"
                disabled={savingConfig}
                onClick={() => void persistConfigNow()}
              >
                {savingConfig ? "Menyimpan..." : "Simpan Pengaturan ke Server"}
              </button>
            </div>

            {syncNotice && <p className="admin-message">{syncNotice}</p>}
          </div>

          <div className="admin-card">
            <h2>IMPORT MASSAL PESERTA</h2>
            <p className="admin-muted">
              Tempel banyak nama sekaligus (1 nama per baris atau dipisah koma).
              Otomatis diurutkan A–Z.
            </p>

            <textarea
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"Contoh:\nAndi Wijaya\nBudi Santoso\nCitra Lestari"}
              className="admin-textarea"
            />

            <div className="admin-actions">
              <button
                type="button"
                className="admin-red"
                disabled={busy}
                onClick={() => importNames(false)}
              >
                Tambah ke Daftar
              </button>
              <button
                type="button"
                className="admin-dark"
                disabled={busy}
                onClick={() => importNames(true)}
              >
                Ganti Seluruh Daftar
              </button>
            </div>

            <div className="admin-excel-row">
              <label className="admin-file">
                <span>{excel ? excel.name : "Pilih Excel (.xlsx/.xls)"}</span>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => setExcel(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="button"
                className="admin-dark"
                disabled={busy}
                onClick={importExcel}
              >
                Import Excel
              </button>
            </div>

            {msg && <p className="admin-message">{msg}</p>}
          </div>

          <div className="admin-card">
            <div className="admin-card-title">
              <h2>RIWAYAT JUARA</h2>
              <button
                type="button"
                className="admin-danger-outline"
                onClick={clearWinners}
              >
                Hapus Riwayat
              </button>
            </div>

            {winners.length ? (
              <div className="admin-winners">
                {winners.map((w) => (
                  <div className="admin-winner-row" key={w.id}>
                    <strong>🏆 {w.nama_peserta}</strong>
                    <span>
                      {w.tanggal_undi
                        ? new Date(w.tanggal_undi)
                            .toLocaleTimeString("id-ID", { hour12: false })
                            .replaceAll(":", ".")
                        : "--.--.--"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="admin-muted">Belum ada pemenang tercatat.</p>
            )}
          </div>
        </div>

        <div className="admin-card admin-management">
          <div className="admin-card-title">
            <div>
              <h2>MANAJEMEN PESERTA</h2>
              <p className="admin-muted">
                {loadingPeserta
                  ? "Memuat seluruh data peserta..."
                  : `Menampilkan ${perPage} data per halaman agar tetap ringan.`}
              </p>
            </div>
            <span className="admin-count tabular">
              {pesertaList.length.toLocaleString("id-ID")} Peserta
            </span>
          </div>

          <div className="admin-add-row">
            <input
              className="admin-input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSingle()}
              placeholder="Masukkan nama peserta baru..."
            />
            <button
              type="button"
              className="admin-red admin-add-btn"
              disabled={busy}
              onClick={addSingle}
            >
              + Tambah
            </button>
          </div>

          <input
            className="admin-input"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau no faktur di admin..."
          />

          <div className="admin-list">
            {filteredPeserta
              .slice((page - 1) * perPage, page * perPage)
              .map((p, i) => (
                <div className="admin-row" key={p.id}>
                  <b className="tabular">#{(page - 1) * perPage + i + 1}</b>
                  <strong>{p.nama}</strong>
                  <button
                    type="button"
                    className="admin-row-delete"
                    onClick={() => remove(p.id)}
                  >
                    Hapus
                  </button>
                </div>
              ))}
            {filteredPeserta.length === 0 && (
              <p className="admin-empty">
                {loadingPeserta
                  ? "Memuat data..."
                  : "Tidak ada peserta ditemukan."}
              </p>
            )}
          </div>

          <footer className="admin-footer">
            <span className="tabular">
              Hal {page} / {totalPages} ({filteredPeserta.length} data)
            </span>
            <div className="admin-pager">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </footer>

          <div className="admin-bottom-meta">
            <small className="admin-sync">Sinkron otomatis lintas-tab.</small>
            <button
              type="button"
              className="admin-reset-link"
              onClick={resetDefault}
            >
              Reset Default
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
