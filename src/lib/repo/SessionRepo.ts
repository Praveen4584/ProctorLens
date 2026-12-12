import { Session } from "../domain/types";
export interface SessionRepo {
  create(s: Session): Promise<void>;
  get(id: string): Promise<Session | null>;
  save(s: Session): Promise<void>;
  list(): Promise<Session[]>;
}
