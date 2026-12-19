"use client";

interface Props {
  winnerName: string | null;
  invoiceNumber?: string | null;
  prizeName?: string;
  onClose: () => void;
}

function formatGrandPrizeLabel(prizeName?: string) {
  const normalized = (prizeName || "").trim().toLowerCase();
  if (normalized.includes("icone") || normalized.includes("icon")) {
    return "All New Honda Icone Matte Black";
  }
  if (normalized.includes("cbr")) {
    return "All New Honda CBR250RR";
  }
  if (!prizeName || !prizeName.trim()) {
    return "All New Honda CBR250RR";
  }
  const trimmed = prizeName.trim();
  return trimmed.toLowerCase().startsWith("all new ")
    ? trimmed
    : `All New ${trimmed}`;
}

export default function WinnerModal({
  winnerName,
  invoiceNumber,
  prizeName,
  onClose,
}: Props) {
  if (!winnerName) return null;

  const grandPrizeText = formatGrandPrizeLabel(prizeName);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="surface w-full max-w-md rounded-3xl border border-amber-400/30 p-7 text-center shadow-2xl">
        <p className="text-xs font-bold tracking-[0.25em] text-amber-400 uppercase">
          Juara Lintasan Grand Prize
        </p>
        <h2 className="mt-2 text-lg font-medium text-zinc-300">
          Pemenang Undian
        </h2>

        <div className="mt-5 rounded-2xl border border-white/10 bg-[#0d0d10] px-5 py-6">
          <div className="text-racing-gradient text-3xl font-black tracking-tight uppercase sm:text-4xl">
            {winnerName}
          </div>
        </div>

        {invoiceNumber && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#141419] px-4 py-3 text-left">
            <span className="block text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              No Faktur
            </span>
            <strong className="tabular mt-0.5 block font-mono text-base text-white">
              {invoiceNumber}
            </strong>
          </div>
        )}

        <p className="mt-5 text-sm leading-relaxed text-zinc-300">
          Berhak atas Grand Prize{" "}
          <strong className="text-white">{grandPrizeText}</strong> dari{" "}
          <strong className="text-white">PT. Nusantara Sakti Group</strong>.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="btn mt-6 w-full py-3.5 text-sm font-black tracking-widest uppercase"
        >
          Tutup &amp; Lanjutkan
        </button>
      </div>
    </div>
  );
}
