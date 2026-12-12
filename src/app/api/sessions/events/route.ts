import { service } from "../../../../lib/container";
import { bearer, body, handle } from "../../../../lib/http";
export const POST = (req: Request) => handle(async () => service.ingest(bearer(req), (await body(req)).events));
