import { AppError } from "./domain/types";

export const bearer = (req: Request) => req.headers.get("authorization")?.replace(/^Bearer /, "");
export async function handle(fn: () => Promise<unknown>) {
  try { return Response.json(await fn()); }
  catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.code, message: e.message }, { status: e.status });
    console.error(e); return Response.json({ error: "internal_error" }, { status: 500 });
  }
}
export const body = async (req: Request) => { try { return await req.json(); } catch { throw new AppError(400, "invalid_json"); } };
