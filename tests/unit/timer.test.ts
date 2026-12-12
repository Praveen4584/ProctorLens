import { describe, expect, it } from "vitest";
import { computeExpiry, DURATION_MS, formatClock, GRACE_MS, judgeSubmission, remainingMs } from "../../src/lib/domain/timer";

describe("timer", () => {
  it("expires 15 minutes after start", () => expect(computeExpiry(1000)).toBe(1000 + DURATION_MS));
  it("remaining never goes negative", () => expect(remainingMs(1000, 5000)).toBe(0));
  it("judges on_time / grace / late", () => {
    expect(judgeSubmission(1000, 1000)).toBe("on_time");
    expect(judgeSubmission(1000, 1000 + GRACE_MS)).toBe("grace");
    expect(judgeSubmission(1000, 1001 + GRACE_MS)).toBe("late");
  });
  it("formats clock", () => { expect(formatClock(DURATION_MS)).toBe("15:00"); expect(formatClock(61_000)).toBe("01:01"); });
});
