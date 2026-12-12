export const DURATION_MS = 60 * 60 * 1000; // 60 minutes
export const GRACE_MS = 10_000;

export const computeExpiry = (startedAt: number) =>
  startedAt + DURATION_MS;

export const remainingMs = (expiresAt: number, now: number) =>
  Math.max(0, expiresAt - now);

export type Timing = "on_time" | "grace" | "late";

export function judgeSubmission(
  expiresAt: number,
  now: number,
  grace = GRACE_MS
): Timing {
  if (now <= expiresAt) return "on_time";
  return now <= expiresAt + grace ? "grace" : "late";
}

export const formatClock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
    s % 60
  ).padStart(2, "0")}`;
};