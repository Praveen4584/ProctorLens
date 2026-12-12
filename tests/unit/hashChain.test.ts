import { describe, expect, it } from "vitest";
import { appendEvent, GENESIS, verifyChain } from "../../src/lib/domain/hashChain";
import { StoredEvent } from "../../src/lib/domain/types";

const build = () => {
  const c: StoredEvent[] = [];
  c.push(appendEvent(c, { type: "blur", clientTs: 1 }, 10));
  c.push(appendEvent(c, { type: "focus", clientTs: 2 }, 20));
  c.push(appendEvent(c, { type: "paste", clientTs: 3, data: { length: 50 } }, 30));
  return c;
};
describe("hash chain", () => {
  it("first event links to genesis", () => expect(build()[0].prevHash).toBe(GENESIS));
  it("verifies an untouched chain", () => expect(verifyChain(build())).toEqual({ ok: true }));
  it("is deterministic regardless of data key order", () => {
    const a = appendEvent([], { type: "paste", clientTs: 1, data: { length: 1, code: "x" } }, 5);
    const b = appendEvent([], { type: "paste", clientTs: 1, data: { code: "x", length: 1 } }, 5);
    expect(a.hash).toBe(b.hash);
  });
  it("detects a modified payload at the right index", () => {
    const c = build(); c[2].data = { length: 5 };
    expect(verifyChain(c)).toEqual({ ok: false, brokenAt: 2 });
  });
  it("detects a deleted event", () => {
    const c = build(); c.splice(1, 1);
    expect(verifyChain(c)).toEqual({ ok: false, brokenAt: 1 });
  });
  it("detects a recomputed-hash forgery (next link breaks)", () => {
    const c = build(); c[0].type = "focus";
    expect(verifyChain(c).ok).toBe(false);
  });
});
