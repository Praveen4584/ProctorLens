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

export type Language =
  | "python"
  | "java"
  | "c"
  | "cpp"
  | "javascript";

export interface ClientEvent {
  type: EventType;
  clientTs: number;
  data?: {
    length?: number;
    code?: string;
    frame?: string;
  };
}

export interface StoredEvent extends ClientEvent {
  seq: number;
  serverTs: number;
  prevHash: string;
  hash: string;
}

export type FlagCode =
  | "focus_without_blur"
  | "duplicate_blur"
  | "out_of_order_timestamp"
  | "clock_skew"
  | "snapshot_too_fast"
  | "excessive_tab_switches"
  | "large_paste"
  | "late_submission"
  | "fullscreen_exit";

export interface Flag {
  code: FlagCode;
  message: string;
  seq?: number;
}

export type Status = "in_progress" | "submitted" | "expired";

export interface Session {
  id: string;
  name: string;
  email: string;

  startedAt: number;
  expiresAt: number;

  status: Status;
  code?: string;
  submittedAt?: number;
  late?: boolean;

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

  answers?: {
    questionId: number;
    code: string;
    language: Language;
  }[];

  questionResults?: {
    questionId: number;
    title: string;
    difficulty: string;
    points: number;
    passed: number;
    total: number;
    score: number;
    results: {
      testCase: number;
      passed: boolean;
      expected: string;
      actual: string;
      error?: string;
      status?: string;
    }[];
  }[];

  events: StoredEvent[];
  flags: Flag[];
}

export class AppError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message?: string) {
    super(message || code);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}