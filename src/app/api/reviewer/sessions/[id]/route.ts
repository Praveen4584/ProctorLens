import { service } from "../../../../../lib/container";
import { handle } from "../../../../../lib/http";
export const GET = (_: Request, { params }: { params: { id: string } }) => handle(() => service.reviewerDetail(params.id));
