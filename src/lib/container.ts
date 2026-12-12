import { MemoryRepo } from "./repo/memoryRepo";
import { createService } from "./service/sessionService";

const g = globalThis as any; // survives Next dev hot-reload
export const service = (g.__svc ??= createService({
  repo: new MemoryRepo(),
  secret: process.env.SESSION_SECRET ?? "dev-only-secret-change-me",
  now: () => Date.now(),
}));
