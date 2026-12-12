import { createHash } from "node:crypto";
import { ClientEvent, StoredEvent } from "./types";

export const GENESIS = "0".repeat(64);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

// Canonical JSON: fixed key order so hashes are reproducible.
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as object).sort().map(k => `${JSON.stringify(k)}:${canon((v as any)[k])}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}
const payload = (e: Pick<StoredEvent, "seq" | "type" | "clientTs" | "serverTs" | "data">) =>
  canon({ seq: e.seq, type: e.type, clientTs: e.clientTs, serverTs: e.serverTs, data: e.data ?? null });

export function appendEvent(chain: StoredEvent[], e: ClientEvent, serverTs: number): StoredEvent {
  const prevHash = chain.length ? chain[chain.length - 1].hash : GENESIS;
  const base = { seq: chain.length, type: e.type, clientTs: e.clientTs, serverTs, data: e.data };
  return { ...base, prevHash, hash: sha(prevHash + payload(base)) };
}

export type ChainResult = { ok: true } | { ok: false; brokenAt: number };
export function verifyChain(chain: StoredEvent[]): ChainResult {
  let prev = GENESIS;
  for (let i = 0; i < chain.length; i++) {
    const e = chain[i];
    if (!e || e.seq !== i || e.prevHash !== prev || e.hash !== sha(prev + payload(e)))
      return { ok: false, brokenAt: i };
    prev = e.hash;
  }
  return { ok: true };
}
