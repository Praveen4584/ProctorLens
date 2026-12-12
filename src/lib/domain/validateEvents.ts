import { ClientEvent, EVENT_TYPES, Flag, StoredEvent } from "./types";

export const MAX_SKEW_MS = 5 * 60 * 1000;
export const MIN_SNAPSHOT_GAP_MS = 25_000;

export function isWellFormed(e: any): e is ClientEvent {
  if (!e || typeof e !== "object") return false;
  if (!EVENT_TYPES.includes(e.type)) return false;
  if (typeof e.clientTs !== "number" || !Number.isFinite(e.clientTs)) return false;

  if (e.type === "paste") {
    const l = e.data?.length;
    if (typeof l !== "number" || !Number.isInteger(l) || l < 0) return false;
  }

  return true;
}

/** Inspect one event against history; returns flags. */
export function checkEvent(
  history: StoredEvent[],
  e: ClientEvent,
  serverNow: number
): Flag[] {
  const flags: Flag[] = [];
  const seq = history.length;

  if (e.type === "fullscreen_exit") {
    flags.push({
      code: "fullscreen_exit",
      message: "Candidate exited full-screen mode",
      seq,
    });
  }

  const lastFocusState = [...history]
    .reverse()
    .find(x => x.type === "blur" || x.type === "focus");

  const last = history[history.length - 1];

  if (e.type === "focus" && lastFocusState?.type !== "blur")
    flags.push({ code: "focus_without_blur", message: "focus event with no preceding blur", seq });

  if (e.type === "blur" && lastFocusState?.type === "blur")
    flags.push({ code: "duplicate_blur", message: "blur while already blurred", seq });

  if (last && e.clientTs < last.clientTs)
    flags.push({ code: "out_of_order_timestamp", message: "client timestamp went backwards", seq });

  if (Math.abs(e.clientTs - serverNow) > MAX_SKEW_MS)
    flags.push({ code: "clock_skew", message: "client clock differs from server by >5 min", seq });

  if (e.type === "snapshot") {
    const prevSnap = [...history].reverse().find(x => x.type === "snapshot");

    if (prevSnap && serverNow - prevSnap.serverTs < MIN_SNAPSHOT_GAP_MS)
      flags.push({ code: "snapshot_too_fast", message: "snapshots arriving faster than 30s cadence", seq });
  }

  return flags;
}