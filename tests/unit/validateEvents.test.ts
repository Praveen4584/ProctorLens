import { describe, expect, it } from "vitest";
import { appendEvent } from "../../src/lib/domain/hashChain";
import { StoredEvent } from "../../src/lib/domain/types";
import { checkEvent, isWellFormed } from "../../src/lib/domain/validateEvents";

const hist = (...evs: [any, number][]) => { const c: StoredEvent[] = []; evs.forEach(([e, t]) => c.push(appendEvent(c, e, t))); return c; };
const codes = (f: any[]) => f.map(x => x.code);

describe("isWellFormed", () => {
  it("rejects unknown type, bad ts, negative/non-int paste length", () => {
    expect(isWellFormed({ type: "x", clientTs: 1 })).toBe(false);
    expect(isWellFormed({ type: "blur", clientTs: "1" })).toBe(false);
    expect(isWellFormed({ type: "paste", clientTs: 1, data: { length: -1 } })).toBe(false);
    expect(isWellFormed(null)).toBe(false);
  });
  it("accepts zero-length paste (UC-03)", () => expect(isWellFormed({ type: "paste", clientTs: 1, data: { length: 0 } })).toBe(true));
});
describe("checkEvent", () => {
  it("flags focus without blur", () => expect(codes(checkEvent([], { type: "focus", clientTs: 100 }, 100))).toContain("focus_without_blur"));
  it("accepts proper blur→focus", () => {
    const h = hist([{ type: "blur", clientTs: 100 }, 100]);
    expect(checkEvent(h, { type: "focus", clientTs: 200 }, 200)).toEqual([]);
  });
  it("flags duplicate blur", () => {
    const h = hist([{ type: "blur", clientTs: 100 }, 100]);
    expect(codes(checkEvent(h, { type: "blur", clientTs: 200 }, 200))).toContain("duplicate_blur");
  });
  it("flags out-of-order timestamps", () => {
    const h = hist([{ type: "blur", clientTs: 500 }, 500]);
    expect(codes(checkEvent(h, { type: "focus", clientTs: 400 }, 600))).toContain("out_of_order_timestamp");
  });
  it("flags clock skew > 5 min", () => expect(codes(checkEvent([], { type: "blur", clientTs: 0 }, 10 * 60_000))).toContain("clock_skew"));
  it("flags snapshots faster than cadence, not on-time ones", () => {
    const h = hist([{ type: "snapshot", clientTs: 1000 }, 1000]);
    expect(codes(checkEvent(h, { type: "snapshot", clientTs: 6000 }, 6000))).toContain("snapshot_too_fast");
    expect(checkEvent(h, { type: "snapshot", clientTs: 31000 }, 31000)).toEqual([]);
  });
});
