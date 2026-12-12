import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "../../src/lib/domain/token";

describe("token", () => {
  const t = signToken("abc", 1000, "s3cret");
  it("round-trips", () => expect(verifyToken(t, "s3cret", 500)).toBe("abc"));
  it("rejects wrong secret, tampering, expiry, junk", () => {
    expect(verifyToken(t, "other", 500)).toBeNull();
    const [, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ sid: "evil", exp: 1000 })).toString("base64url") + "." + sig;
    expect(verifyToken(forged, "s3cret", 500)).toBeNull();
    expect(verifyToken(t, "s3cret", 1001)).toBeNull();
    expect(verifyToken("garbage", "s3cret", 0)).toBeNull();
    expect(verifyToken(undefined, "s3cret", 0)).toBeNull();
  });
});
