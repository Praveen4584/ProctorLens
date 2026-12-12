import { service } from "../../../../lib/container";
import { handle } from "../../../../lib/http";
export const GET = () => handle(() => service.reviewerList());
