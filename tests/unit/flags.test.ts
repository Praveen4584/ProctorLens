import { describe, expect, it } from "vitest";
import { appendEvent } from "../../src/lib/domain/hashChain";
import { summarizeFlags } from "../../src/lib/domain/flags";
import { ClientEvent, StoredEvent } from "../../src/lib/domain/types";

const chain = (evs: ClientEvent[]) => { const c: StoredEvent[] = []; evs.forEach((e, i) => c.push(appendEvent(c, e, i))); return c; };
const codes = (f: any[]) => f.map(x => x.code);

describe("summarizeFlags", () => {
  it("3 blurs is fine, 4 is flagged", () => {
    const b = (n: number) => chain(Array.from({ length: n }, (_, i) => ({ type: "blur" as const, clientTs: i })));
    expect(codes(summarizeFlags(b(3)))).not.toContain("excessive_tab_switches");
    expect(codes(summarizeFlags(b(4)))).toContain("excessive_tab_switches");
  });
  it("paste of exactly 100 ok, 101 flagged", () => {
    expect(summarizeFlags(chain([{ type: "paste", clientTs: 1, data: { length: 100 } }]))).toEqual([]);
    expect(codes(summarizeFlags(chain([{ type: "paste", clientTs: 1, data: { length: 101 } }])))).toEqual(["large_paste"]);
  });
  it("includes server flags and late submission", () => {
    const f = summarizeFlags([], [{ code: "clock_skew", message: "x" }], true);
    expect(codes(f)).toEqual(["clock_skew", "late_submission"]);
  });
});
