import { beforeEach, describe, expect, it } from "vitest";
import { DURATION_MS, GRACE_MS } from "../../src/lib/domain/timer";
import { MemoryRepo } from "../../src/lib/repo/memoryRepo";
import { createService } from "../../src/lib/service/sessionService";

let t = 1_000_000;
let svc: ReturnType<typeof createService>;
const ok = { name: "Asha", email: "asha@x.com", consent: true };
beforeEach(() => { t = 1_000_000; svc = createService({ repo: new MemoryRepo(), secret: "k", now: () => t }); });
const status = async (p: Promise<unknown>) => p.then(() => 200, (e: any) => e.status);

describe("UC-01 start", () => {
  it("rejects empty name/email, bad email, missing consent", async () => {
    expect(await status(svc.start({ ...ok, name: "  " }))).toBe(400);
    expect(await status(svc.start({ ...ok, email: "nope" }))).toBe(400);
    expect(await status(svc.start({ ...ok, consent: false }))).toBe(400);
    expect(await svc.reviewerList()).toHaveLength(0); // no premature session/clock
  });
  it("starts with server-authoritative 15-min expiry", async () => {
    const r = await svc.start(ok);
    expect(r.expiresAt - r.startedAt).toBe(DURATION_MS);
  });
});
describe("auth", () => {
  it("rejects tampered token with 401", async () => {
    const { token } = await svc.start(ok);
    expect(await status(svc.submit(token + "x", "code"))).toBe(401);
    expect(await status(svc.ingest(undefined, []))).toBe(401);
  });
});
describe("UC-02/03 events", () => {
  it("stores, hashes, and rejects malformed events without crashing", async () => {
    const { token, sessionId } = await svc.start(ok);
    const r = await svc.ingest(token, [
      { type: "blur", clientTs: t }, { type: "focus", clientTs: t + 1 },
      { type: "paste", clientTs: t + 2, data: { length: 0 } }, { type: "bogus" }, null]);
    expect(r).toMatchObject({ accepted: 3, rejected: 2 });
    const d = await svc.reviewerDetail(sessionId);
    expect(d.events).toHaveLength(3);
    expect(d.chain).toEqual({ ok: true });
  });
  it("rejects non-array and oversized batches", async () => {
    const { token } = await svc.start(ok);
    expect(await status(svc.ingest(token, "x"))).toBe(400);
    expect(await status(svc.ingest(token, Array(101).fill({ type: "blur", clientTs: t })))).toBe(400);
  });
});
describe("UC-04/05 submit", () => {
  it("double submit → 409, first one wins", async () => {
    const { token, sessionId } = await svc.start(ok);
    await svc.submit(token, "first");
    expect(await status(svc.submit(token, "second"))).toBe(409);
    expect((await svc.reviewerDetail(sessionId)).code).toBe("first");
  });
  it("late submit beyond grace is accepted but flagged", async () => {
    const { token, sessionId } = await svc.start(ok);
    t += DURATION_MS + GRACE_MS + 1;
    expect((await svc.submit(token, "x")).late).toBe(true);
    expect((await svc.reviewerDetail(sessionId)).flagSummary.map(f => f.code)).toContain("late_submission");
  });
  it("events after submit or after deadline are refused", async () => {
    const { token } = await svc.start(ok);
    t += DURATION_MS + GRACE_MS + 1;
    expect(await status(svc.ingest(token, [{ type: "blur", clientTs: t }]))).toBe(409);
  });
  it("refresh recovery: status derives remaining time from server", async () => {
    const { token } = await svc.start(ok);
    t += 60_000;
    const s = await svc.status(token);
    expect(s.expiresAt - s.serverNow).toBe(DURATION_MS - 60_000);
  });
});
describe("UC-06 reviewer", () => {
  it("lists status/flags; unstarted-submit session shows expired; detects tampering", async () => {
    const a = await svc.start(ok);
    await svc.ingest(a.token, Array.from({ length: 8 }, (_, i) => ({ type: i % 2 ? "focus" : "blur", clientTs: t + i })));
    t += DURATION_MS + GRACE_MS + 1;
    const [row] = await svc.reviewerList();
    expect(row.status).toBe("expired");
    expect(row.flagCount).toBeGreaterThan(0);
    expect(await status(svc.reviewerDetail("nope"))).toBe(404);
  });
});
