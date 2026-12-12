import { service } from "../../../../lib/container";
import { body, handle } from "../../../../lib/http";
export const POST = (req: Request) => handle(async () => service.start(await body(req)));
