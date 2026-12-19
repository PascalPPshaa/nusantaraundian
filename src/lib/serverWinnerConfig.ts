import type { GrandPrizeKey } from "./grandPrizeConfig";
import type { WinnerConfig } from "./winnerConfig";

export interface ServerWinnerConfig extends WinnerConfig {
  grandPrizeKey?: GrandPrizeKey;
}

export async function fetchServerWinnerConfig(): Promise<ServerWinnerConfig | null> {
  try {
    const res = await fetch("/api/undian/pengaturan", {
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
): Promise<{ ok: boolean; status: number }> {
  try {
    const res = await fetch("/api/undian/pengaturan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(cfg),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}
