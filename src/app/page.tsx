"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import HeroSection from "@/components/HeroSection";
import AdminDashboard from "@/components/AdminDashboard";
import type { PesertaItem } from "@/components/TrackRaceArena";

export default function Home() {
  const router = useRouter();
  const [pesertaList, setPesertaList] = useState<PesertaItem[]>([]);
  const [admin, setAdmin] = useState(false);

  const loadPeserta = async () => {
    try {
      const r = await fetch("/api/peserta?all=1", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      if (Array.isArray(d)) setPesertaList(d);
    } catch {
      // abaikan error jaringan sementara
    }
  };

  useEffect(() => {
    loadPeserta();

    const sync = () => setAdmin(location.hash === "#admin");
    sync();
    addEventListener("hashchange", sync);
    return () => removeEventListener("hashchange", sync);
  }, []);

  const importMassal = async (n: string[], replace: boolean) => {
    if (replace) {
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

      <HeroSection
        totalPeserta={pesertaList.length}
        onMulaiUndian={() => router.push("/arena")}
      />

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
