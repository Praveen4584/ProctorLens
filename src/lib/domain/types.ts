export type EventType =
  | "blur"
  | "focus"
  | "paste"
  | "snapshot"
  | "fullscreen_exit";

export const EVENT_TYPES: EventType[] = [
  "blur",
  "focus",
  "paste",
  "snapshot",
  "fullscreen_exit",
];

export interface ClientEvent {
  type: EventType;
  clientTs: number; // ms epoch from the browser (untrusted)
  data?: { length?: number; code?: string; frame?: string };
}
export interface StoredEvent extends ClientEvent {
  seq: number;
  serverTs: number; // authoritative
  prevHash: string;
  hash: string;
}
export type FlagCode =
  | "focus_without_blur" | "duplicate_blur" | "out_of_order_timestamp"
  | "clock_skew" | "snapshot_too_fast" | "excessive_tab_switches"
  | "large_paste"
  | "late_submission"
  | "fullscreen_exit";
export interface Flag { code: FlagCode; message: string; seq?: number }

export type Status = "in_progress" | "submitted" | "expired";
export interface Session {
  id: string; name: string; email: string;
  startedAt: number; expiresAt: number;
  status: Status; code?: string; submittedAt?: number; late?: boolean;
  score?: number | null;
  evaluation?: {
  score: number;
  checks: {
    name: string;
    points: number;
    passed: boolean;
  }[];
  message: string;
};
  events: StoredEvent[]; flags: Flag[]; // flags = server-validation flags
}
export class AppError extends Error {
  constructor(public status: number, public code: string, message?: string) { super(message ?? code); }
}
