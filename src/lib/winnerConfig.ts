export const WINNER_CONFIG_KEY = "nss_winner_config_v1";

export interface WinnerConfig {
  enabled: boolean;
  winnerId: number | null;
  winnerName: string | null;
  autoDisable: boolean;
}

export const DEFAULT_WINNER_CONFIG: WinnerConfig = {
  enabled: false,
  winnerId: null,
  winnerName: null,
  autoDisable: true,
};

export function readWinnerConfig(): WinnerConfig {
  if (typeof window === "undefined") return DEFAULT_WINNER_CONFIG;
  try {
    const raw = window.localStorage.getItem(WINNER_CONFIG_KEY);
    if (!raw) return DEFAULT_WINNER_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled),
      winnerId: typeof parsed?.winnerId === "number" ? parsed.winnerId : null,
      winnerName:
        typeof parsed?.winnerName === "string" ? parsed.winnerName : null,
      autoDisable:
        typeof parsed?.autoDisable === "boolean" ? parsed.autoDisable : true,
    };
  } catch {
    return DEFAULT_WINNER_CONFIG;
  }
}

export function writeWinnerConfig(config: WinnerConfig) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WINNER_CONFIG_KEY, JSON.stringify(config));
  window.dispatchEvent(new Event("winner-config-change"));
}
