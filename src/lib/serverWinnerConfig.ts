import type { GrandPrizeKey } from "./grandPrizeConfig";
import type { WinnerConfig } from "./winnerConfig";

export interface ServerWinnerConfig extends WinnerConfig {
  grandPrizeKey?: GrandPrizeKey;
}

export interface FetchServerConfigResult {
  ok: boolean;
  status: number;
  config: ServerWinnerConfig | null;
  error?: string;
}

export interface SaveServerConfigResult {
  ok: boolean;
  status: number;
  error?: string;
}

function normalizePrizeKey(val: unknown): GrandPrizeKey {
  return val === "icon-matte-black" ? "icon-matte-black" : "cbr250rr";
}

export async function fetchServerWinnerConfigWithStatus(): Promise<FetchServerConfigResult> {
  try {
    const res = await fetch(`/api/undian/pengaturan?_t=${Date.now()}`, {
      cache: "no-store",
      credentials: "include",
    });

    const data = (await res.json().catch(() => ({}))) as Partial<
      ServerWinnerConfig & { error?: string }
    >;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        config: null,
        error: typeof data?.error === "string" ? data.error : `HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      status: res.status,
      config: {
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
        grandPrizeKey: normalizePrizeKey(data.grandPrizeKey),
      },
    };
  } catch {
    return {
      ok: false,
      status: 0,
      config: null,
      error: "Gagal terhubung ke server",
    };
  }
}

export async function fetchServerWinnerConfig(): Promise<ServerWinnerConfig | null> {
  const res = await fetchServerWinnerConfigWithStatus();
  return res.ok ? res.config : null;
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
