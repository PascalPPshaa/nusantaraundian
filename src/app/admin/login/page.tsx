"use client";

import { useState } from "react";

export default function Login() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const f = new FormData(e.currentTarget);
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(f)),
      });

      if (r.ok) {
        location.href = "/admin";
        return;
      }

      const data = await r.json().catch(() => null);
      setError(data?.error || "Username atau password salah.");
    } catch {
      setError("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#09090b] px-4 py-10 text-white">
      {/* Latar belakang grid halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:32px_32px]"
      />

      {/* Ambient glow merah & amber */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-red-600/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-amber-500/15 blur-[110px]"
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Header Brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2 backdrop-blur-md">
            <b className="text-lg font-black tracking-wider text-red-500">NSS</b>
            <span className="h-5 w-px bg-white/15" />
            <div className="text-left leading-tight">
              <strong className="block text-[11px] font-bold tracking-wider text-white">
                PT. NUSANTARA SAKTI GROUP
              </strong>
              <small className="block text-[9px] tracking-widest text-zinc-400">
                DEALER RESMI SEPEDA MOTOR HONDA
              </small>
            </div>
          </div>
          <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-red-300 uppercase">
            ● Racing Showdown 2026
          </span>
        </div>

        {/* Kartu Login */}
        <form
          onSubmit={submit}
          className="surface relative overflow-hidden rounded-3xl border border-white/12 bg-[#111115]/90 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-8"
        >
          {/* Garis aksen atas */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-red-500 to-transparent"
          />

          <div className="mb-6">
            <p className="text-[11px] font-bold tracking-[0.2em] text-amber-400 uppercase">
              Panel Kontrol Khusus
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
              Admin <span className="text-racing-gradient">Login</span>
            </h1>
            <p className="mt-1.5 text-xs text-zinc-400">
              Masuk untuk mengelola peserta, pemenang pilihan, dan riwayat juara.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-zinc-300 uppercase"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="Masukkan username admin"
                required
                className="w-full rounded-xl border border-white/10 bg-[#0b0b0e] px-4 py-3 text-sm text-white placeholder-zinc-500 transition outline-none focus:border-red-500/80 focus:ring-2 focus:ring-red-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold tracking-wider text-zinc-300 uppercase"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#0b0b0e] px-4 py-3 pr-20 text-sm text-white placeholder-zinc-500 transition outline-none focus:border-red-500/80 focus:ring-2 focus:ring-red-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-400 transition hover:bg-white/5 hover:text-white"
                >
                  {showPassword ? "Sembunyi" : "Lihat"}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn mt-6 w-full py-3.5 text-xs font-black tracking-[0.2em] uppercase transition disabled:opacity-50"
          >
            {loading ? "Memverifikasi..." : "Masuk ke Dashboard →"}
          </button>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-400">
            <a href="/" className="transition hover:text-white">
              ← Kembali ke Beranda
            </a>
            <span className="text-[11px] text-zinc-500">Akses Terproteksi</span>
          </div>
        </form>
      </div>
    </main>
  );
}
