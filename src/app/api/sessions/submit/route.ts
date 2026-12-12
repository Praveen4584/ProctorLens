import { service } from "../../../../lib/container";
import { bearer, body, handle } from "../../../../lib/http";

export const POST = (req: Request) =>
  handle(async () => {
    const data = await body(req);

    return service.submit(
      bearer(req),
      data
    );
  });