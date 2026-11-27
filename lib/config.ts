// Server-side configuration. Values are read lazily so builds work without secrets.

export function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function positiveInt(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export const config = {
  get timeZone() {
    return process.env.APP_TIMEZONE?.trim() || "UTC";
  },
  get maxAutoNudges() {
    return positiveInt("MAX_AUTO_NUDGES", 3);
  },
  get nudgeDailyLimit() {
    return positiveInt("NUDGE_DAILY_LIMIT", 100);
  },
  get aiDailyLimit() {
    return positiveInt("AI_DAILY_LIMIT", 200);
  },
  /** Minimum gap between two manual sends for the same invoice. */
  manualCooldownSeconds: 60 * 60,
  /**
   * Automated cadence: 3 days, minus 2 hours of tolerance because a daily cron
   * does not fire at exactly the same minute (otherwise it slips to 4 days).
   */
  cronGapSeconds: 3 * 86_400 - 2 * 3600,
};
