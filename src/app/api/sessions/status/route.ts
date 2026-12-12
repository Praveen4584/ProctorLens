import { service } from "../../../../lib/container";
import { bearer, handle } from "../../../../lib/http";
export const GET = (req: Request) => handle(async () => service.status(bearer(req)));
