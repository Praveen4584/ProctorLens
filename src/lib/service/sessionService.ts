import { evaluateSubmission } from "../domain/scoring";
import { randomUUID } from "node:crypto";
import { appendEvent, verifyChain } from "../domain/hashChain";
import { summarizeFlags } from "../domain/flags";
import { computeExpiry, GRACE_MS, judgeSubmission } from "../domain/timer";
import { signToken, verifyToken } from "../domain/token";
import { AppError, ClientEvent, Session, Status } from "../domain/types";
import { checkEvent, isWellFormed } from "../domain/validateEvents";
import { SessionRepo } from "../repo/SessionRepo";

export interface Deps { repo: SessionRepo; secret: string; now: () => number }
const TOKEN_TTL_AFTER_EXPIRY = 60 * 60 * 1000; // lets late submits be flagged, not 401-ed
const MAX_BATCH = 100, MAX_CODE = 50_000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function effectiveStatus(s: Session, now: number): Status {
  return s.status === "in_progress" && now > s.expiresAt + GRACE_MS ? "expired" : s.status;
}

export function createService({ repo, secret, now }: Deps) {
  async function auth(token?: string) {
    const sid = verifyToken(token, secret, now());
    if (!sid) throw new AppError(401, "invalid_token");
    const s = await repo.get(sid);
    if (!s) throw new AppError(404, "session_not_found");
    return s;
  }
  return {
    async start(input: { name?: string; email?: string; consent?: boolean }) {
      const name = input.name?.trim(), email = input.email?.trim();
      if (!name || !email || !EMAIL.test(email)) throw new AppError(400, "invalid_candidate", "Name and valid email are required");
      if (input.consent !== true) throw new AppError(400, "consent_required");
      const t = now();
      const s: Session = { id: randomUUID(), name, email, startedAt: t, expiresAt: computeExpiry(t),
        status: "in_progress", events: [], flags: [], score: null };
      await repo.create(s);
      return { sessionId: s.id, token: signToken(s.id, s.expiresAt + TOKEN_TTL_AFTER_EXPIRY, secret),
        startedAt: s.startedAt, expiresAt: s.expiresAt, serverNow: t };
    },
    /** Lets the client recover its clock after a refresh (derives from server times). */
    async status(token?: string) {
      const s = await auth(token);
      return { status: effectiveStatus(s, now()), startedAt: s.startedAt, expiresAt: s.expiresAt, serverNow: now() };
    },
    async ingest(token: string | undefined, events: unknown) {
      const s = await auth(token);
      if (!Array.isArray(events) || events.length > MAX_BATCH) throw new AppError(400, "invalid_batch");
      const t = now();
      if (s.status !== "in_progress" || t > s.expiresAt + GRACE_MS) throw new AppError(409, "session_closed");
      let accepted = 0, rejected = 0;
      for (const e of events) {
        if (!isWellFormed(e)) { rejected++; continue; }
        s.flags.push(...checkEvent(s.events, e as ClientEvent, t));
        s.events.push(appendEvent(s.events, e as ClientEvent, t));
        accepted++;
      }
      await repo.save(s);
      return { accepted, rejected, serverNow: t };
    },
    async submit(token: string | undefined, code: unknown) {
      const s = await auth(token);
      if (s.status === "submitted") throw new AppError(409, "already_submitted");
      if (typeof code !== "string" || code.length > MAX_CODE) throw new AppError(400, "invalid_code");
      const t = now();
      s.status = "submitted";
      s.code = code;
      s.score = evaluateSubmission(code).score;
      s.submittedAt = t;
      s.late = judgeSubmission(s.expiresAt, t) === "late";
      await repo.save(s);
      return { status: s.status, late: s.late, submittedAt: t };
    },
    async reviewerList() {
      const t = now();
      return (await repo.list()).sort((a, b) => b.startedAt - a.startedAt).map(s => ({
        id: s.id, name: s.name, email: s.email, status: effectiveStatus(s, t),
        score: s.score ?? null, startedAt: s.startedAt,
        flagCount: summarizeFlags(s.events, s.flags, s.late).length }));
    },
    async reviewerDetail(id: string) {
      const s = await repo.get(id);
      if (!s) throw new AppError(404, "session_not_found");
      return { ...s, status: effectiveStatus(s, now()), chain: verifyChain(s.events),
        flagSummary: summarizeFlags(s.events, s.flags, s.late) };
    },
  };
}
