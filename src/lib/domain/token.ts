import { createHmac, timingSafeEqual } from "node:crypto";

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const mac = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest("base64url");

export function signToken(sid: string, exp: number, secret: string) {
  const body = b64(JSON.stringify({ sid, exp }));
  return `${body}.${mac(body, secret)}`;
}
/** Returns session id or null if malformed / tampered / expired. */
export function verifyToken(token: string | undefined, secret: string, now: number): string | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(mac(body, secret));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { sid, exp } = JSON.parse(Buffer.from(body, "base64url").toString());
    return typeof sid === "string" && typeof exp === "number" && now <= exp ? sid : null;
  } catch { return null; }
}
