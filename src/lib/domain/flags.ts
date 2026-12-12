import { Flag, StoredEvent } from "./types";

export const MAX_TAB_SWITCHES = 3;
export const LARGE_PASTE = 100;

/** Behavioural flags derived from the log (pure; recomputed on read). */
export function summarizeFlags(events: StoredEvent[], serverFlags: Flag[] = [], late = false): Flag[] {
  const out: Flag[] = [...serverFlags];
  const blurs = events.filter(e => e.type === "blur").length;
  if (blurs > MAX_TAB_SWITCHES)
    out.push({ code: "excessive_tab_switches", message: `${blurs} tab switches (limit ${MAX_TAB_SWITCHES})` });
  for (const e of events)
    if (e.type === "paste" && (e.data?.length ?? 0) > LARGE_PASTE)
      out.push({ code: "large_paste", message: `paste of ${e.data!.length} chars`, seq: e.seq });
  if (late) out.push({ code: "late_submission", message: "submitted after grace period" });
  return out;
}
