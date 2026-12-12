import { Session } from "../domain/types";
import { SessionRepo } from "./SessionRepo";

export class MemoryRepo implements SessionRepo {
  private m = new Map<string, Session>();
  async create(s: Session) { this.m.set(s.id, structuredClone(s)); }
  async get(id: string) { const s = this.m.get(id); return s ? structuredClone(s) : null; }
  async save(s: Session) { this.m.set(s.id, structuredClone(s)); }
  async list() { return [...this.m.values()].map(s => structuredClone(s)); }
}
