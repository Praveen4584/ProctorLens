import { randomUUID } from "node:crypto";

import { evaluateQuestion } from "../domain/judge0";
import { QUESTIONS, Language } from "../domain/scoring";
import { appendEvent, verifyChain } from "../domain/hashChain";
import { summarizeFlags } from "../domain/flags";
import {
  computeExpiry,
  GRACE_MS,
  judgeSubmission,
} from "../domain/timer";
import { signToken, verifyToken } from "../domain/token";
import {
  AppError,
  ClientEvent,
  Session,
  Status,
} from "../domain/types";
import {
  checkEvent,
  isWellFormed,
} from "../domain/validateEvents";
import { SessionRepo } from "../repo/SessionRepo";

export interface Deps {
  repo: SessionRepo;
  secret: string;
  now: () => number;
}

const TOKEN_TTL_AFTER_EXPIRY = 60 * 60 * 1000;
const MAX_BATCH = 100;
const MAX_CODE = 50_000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SUPPORTED_LANGUAGES: Language[] = [
  "python",
  "java",
  "c",
  "cpp",
  "javascript",
];

export function effectiveStatus(
  s: Session,
  now: number
): Status {
  return s.status === "in_progress" &&
    now > s.expiresAt + GRACE_MS
    ? "expired"
    : s.status;
}

export function createService({
  repo,
  secret,
  now,
}: Deps) {
  async function auth(token?: string) {
    const sid = verifyToken(token, secret, now());

    if (!sid) {
      throw new AppError(401, "invalid_token");
    }

    const s = await repo.get(sid);

    if (!s) {
      throw new AppError(404, "session_not_found");
    }

    return s;
  }

  return {
    async start(input: {
      name?: string;
      email?: string;
      consent?: boolean;
    }) {
      const name = input.name?.trim();
      const email = input.email?.trim();

      if (!name || !email || !EMAIL.test(email)) {
        throw new AppError(
          400,
          "invalid_candidate",
          "Name and valid email are required"
        );
      }

      if (input.consent !== true) {
        throw new AppError(400, "consent_required");
      }

      const t = now();

      const s: Session = {
        id: randomUUID(),
        name,
        email,
        startedAt: t,
        expiresAt: computeExpiry(t),
        status: "in_progress",
        events: [],
        flags: [],
        score: null,
      };

      await repo.create(s);

      return {
        sessionId: s.id,
        token: signToken(
          s.id,
          s.expiresAt + TOKEN_TTL_AFTER_EXPIRY,
          secret
        ),
        startedAt: s.startedAt,
        expiresAt: s.expiresAt,
        serverNow: t,
      };
    },

    async status(token?: string) {
      const s = await auth(token);

      return {
        status: effectiveStatus(s, now()),
        startedAt: s.startedAt,
        expiresAt: s.expiresAt,
        serverNow: now(),
      };
    },

    async ingest(
      token: string | undefined,
      events: unknown
    ) {
      const s = await auth(token);

      if (
        !Array.isArray(events) ||
        events.length > MAX_BATCH
      ) {
        throw new AppError(400, "invalid_batch");
      }

      const t = now();

      if (
        s.status !== "in_progress" ||
        t > s.expiresAt + GRACE_MS
      ) {
        throw new AppError(409, "session_closed");
      }

      let accepted = 0;
      let rejected = 0;

      for (const e of events) {
        if (!isWellFormed(e)) {
          rejected++;
          continue;
        }

        s.flags.push(
          ...checkEvent(s.events, e as ClientEvent, t)
        );

        s.events.push(
          appendEvent(s.events, e as ClientEvent, t)
        );

        accepted++;
      }

      await repo.save(s);

      return {
        accepted,
        rejected,
        serverNow: t,
      };
    },

    async run(
      token: string | undefined,
      payload: unknown
    ) {
      const s = await auth(token);

      if (
        s.status !== "in_progress" ||
        effectiveStatus(s, now()) !== "in_progress"
      ) {
        throw new AppError(409, "session_closed");
      }

      if (!payload || typeof payload !== "object") {
        throw new AppError(400, "invalid_execution");
      }

      const data = payload as {
        questionId: number;
        code: string;
        language: Language;
      };

      if (
        !Number.isInteger(data.questionId) ||
        !QUESTIONS.some(q => q.id === data.questionId) ||
        typeof data.code !== "string" ||
        !data.code.trim() ||
        data.code.length > MAX_CODE ||
        !SUPPORTED_LANGUAGES.includes(data.language)
      ) {
        throw new AppError(400, "invalid_execution");
      }

      return evaluateQuestion(
        data.code,
        data.questionId,
        data.language
      );
    },

    async submit(
      token: string | undefined,
      payload: unknown
    ) {
      const s = await auth(token);

      if (s.status === "submitted") {
        throw new AppError(409, "already_submitted");
      }

      if (
        s.status !== "in_progress" ||
        now() > s.expiresAt + GRACE_MS
      ) {
        throw new AppError(409, "session_closed");
      }

      if (
        !payload ||
        typeof payload !== "object"
      ) {
        throw new AppError(400, "invalid_submission");
      }

      const data = payload as {
        answers?: {
          questionId: number;
          code: string;
          language: string;
        }[];
      };

      const answers = data.answers;

      if (
        !Array.isArray(answers) ||
        answers.length === 0 ||
        answers.length > QUESTIONS.length
      ) {
        throw new AppError(400, "invalid_answers");
      }

      const seenQuestions = new Set<number>();

      for (const answer of answers) {
        if (
          !answer ||
          !Number.isInteger(answer.questionId) ||
          !QUESTIONS.some(
            q => q.id === answer.questionId
          ) ||
          seenQuestions.has(answer.questionId) ||
          typeof answer.code !== "string" ||
          answer.code.length > MAX_CODE ||
          !SUPPORTED_LANGUAGES.includes(
            answer.language as Language
          )
        ) {
          throw new AppError(400, "invalid_answer");
        }

        seenQuestions.add(answer.questionId);
      }

      // Evaluate all submitted answers simultaneously.
      const results = await Promise.all(
        answers.map((answer) =>
          evaluateQuestion(
            answer.code,
            answer.questionId,
            answer.language as Language
          )
        )
      );

      const totalScore = results.reduce(
        (sum, result) => sum + result.score,
        0
      );

      const t = now();

      s.status = "submitted";

      s.code = answers
        .map(
          a =>
            `Question ${a.questionId} (${a.language}):\n${a.code}`
        )
        .join("\n\n");

      s.answers = answers.map(a => ({
        questionId: a.questionId,
        code: a.code,
        language: a.language as Language,
      }));

      s.questionResults = results;
      s.score = totalScore;
      s.submittedAt = t;
      s.late = judgeSubmission(s.expiresAt, t) === "late";

      await repo.save(s);

      return {
        status: s.status,
        late: s.late,
        submittedAt: t,
        score: totalScore,
        maxScore: QUESTIONS.reduce(
          (sum, q) => sum + q.points,
          0
        ),
        questionResults: results,
      };
    },

    async reviewerList() {
      const t = now();

      return (await repo.list())
        .sort(
          (a, b) => b.startedAt - a.startedAt
        )
        .map(s => ({
          id: s.id,
          name: s.name,
          email: s.email,
          status: effectiveStatus(s, t),
          score: s.score ?? null,
          startedAt: s.startedAt,
          flagCount: summarizeFlags(
            s.events,
            s.flags,
            s.late
          ).length,
        }));
    },

    async reviewerDetail(id: string) {
      const s = await repo.get(id);

      if (!s) {
        throw new AppError(404, "session_not_found");
      }

      return {
        ...s,
        status: effectiveStatus(s, now()),
        chain: verifyChain(s.events),
        flagSummary: summarizeFlags(
          s.events,
          s.flags,
          s.late
        ),
      };
    },
  };
}