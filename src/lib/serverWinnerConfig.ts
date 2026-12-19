import type { GrandPrizeKey } from "./grandPrizeConfig";
import type { WinnerConfig } from "./winnerConfig";

export interface ServerWinnerConfig extends WinnerConfig {
  grandPrizeKey?: GrandPrizeKey;
}

export interface SaveServerConfigResult {
  ok: boolean;
  status: number;
  error?: string;
}

export async function fetchServerWinnerConfig(): Promise<ServerWinnerConfig | null> {
  try {
    const res = await fetch(`/api/undian/pengaturan?_t=${Date.now()}`, {
      cache: "no-store",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ServerWinnerConfig>;
    return {
      enabled: Boolean(data.enabled),
      winnerId:
        typeof data.winnerId === "number" && Number.isFinite(data.winnerId)
          ? data.winnerId
          : null,
      winnerName:
        typeof data.winnerName === "string" && data.winnerName.trim()
          ? data.winnerName.trim()
          : null,
      autoDisable: data.autoDisable !== false,
      grandPrizeKey:
        data.grandPrizeKey === "icon-matte-black"
          ? "icon-matte-black"
          : "cbr250rr",
    };
  } catch {
    return null;
  }
}

export async function saveServerWinnerConfig(
  cfg: ServerWinnerConfig,
): Promise<SaveServerConfigResult> {
  try {
    const res = await fetch("/api/undian/pengaturan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(cfg),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok,
      status: res.status,
      error: typeof data?.error === "string" ? data.error : undefined,
    };
  } catch {
    return { ok: false, status: 0, error: "Gagal terhubung ke server" };
  }
}
