export type GrandPrizeKey = "cbr250rr" | "icon-matte-black";

export interface GrandPrizeOption {
  key: GrandPrizeKey;
  namaHadiah: string;
  shortLabel: string;
  badge: string;
  fotoUrl: string;
  fileLabel: string;
}

export const GRAND_PRIZE_OPTIONS: GrandPrizeOption[] = [
  {
    key: "cbr250rr",
    namaHadiah: "Honda CBR250RR",
    shortLabel: "CBR250RR",
    badge: "MATTE NAVY • RED FRAME",
    fotoUrl: "/cbr250rr.jpg",
    fileLabel: "cbr250rr.jpg",
  },
  {
    key: "icon-matte-black",
    namaHadiah: "Icone Matte Black",
    shortLabel: "ICONE MATTE BLACK",
    badge: "MATTE BLACK • ELECTRIC",
    fotoUrl: "/icone-matte-black.jpg",
    fileLabel: "icone-matte-black.jpg",
  },
];

export const GRAND_PRIZE_STORAGE_KEY = "nss_grand_prize_v1";
export const GRAND_PRIZE_EVENT = "grand-prize-change";

export function getGrandPrizeOption(key?: string | null): GrandPrizeOption {
  return (
    GRAND_PRIZE_OPTIONS.find((item) => item.key === key) ||
    GRAND_PRIZE_OPTIONS[0]
  );
}

export function readGrandPrize(): GrandPrizeOption {
  if (typeof window === "undefined") return GRAND_PRIZE_OPTIONS[0];
  try {
    const raw = window.localStorage.getItem(GRAND_PRIZE_STORAGE_KEY);
    if (!raw) return GRAND_PRIZE_OPTIONS[0];
    const parsed = JSON.parse(raw) as { key?: string };
    return getGrandPrizeOption(parsed?.key);
  } catch {
    return GRAND_PRIZE_OPTIONS[0];
  }
}

export function writeGrandPrize(key: GrandPrizeKey): GrandPrizeOption {
  const option = getGrandPrizeOption(key);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        GRAND_PRIZE_STORAGE_KEY,
        JSON.stringify({ key: option.key, updatedAt: Date.now() }),
      );
      window.dispatchEvent(new Event(GRAND_PRIZE_EVENT));
    } catch {
      // abaikan error storage
    }
  }
  return option;
}
