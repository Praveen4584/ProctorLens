import {
  Language,
  QUESTIONS,
  normalizeOutput,
} from "./scoring";

const LANGUAGE_IDS: Record<Language, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  javascript: 63,
  python: 71,
};

const API_URL = (
  process.env.JUDGE0_API_URL || "https://ce.judge0.com"
).replace(/\/$/, "");

type Judge0Response = {
  token?: string;
  status?: {
    id: number;
    description: string;
  };
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
};

async function judge0Request(
  path: string,
  options: RequestInit = {}
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  const token = process.env.JUDGE0_AUTH_TOKEN;

  if (token) {
    headers["X-Auth-Token"] = token;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Judge0 request failed: ${response.status}`);
  }

  return response.json();
}

async function executeTest(
  code: string,
  language: Language,
  input: string
) {
  const submission = await judge0Request(
    "/submissions?base64_encoded=false&wait=false",
    {
      method: "POST",
      body: JSON.stringify({
        source_code: code,
        language_id: LANGUAGE_IDS[language],
        stdin: input,
        cpu_time_limit: 2,
        wall_time_limit: 5,
        memory_limit: 128000,
      }),
    }
  ) as Judge0Response;

  if (!submission.token) {
    throw new Error("Judge0 did not return a submission token");
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 500));

    const result = await judge0Request(
      `/submissions/${submission.token}?base64_encoded=false`
    ) as Judge0Response;

    // Status 1 = In Queue, 2 = Processing
    if (result.status && result.status.id > 2) {
      return {
        status: result.status.description,
        output: result.stdout ?? "",
        error:
          result.compile_output ||
          result.stderr ||
          result.message ||
          "",
      };
    }
  }

  throw new Error("Code execution timed out");
}

export async function evaluateQuestion(
  code: string,
  questionId: number,
  language: Language
) {
  const question = QUESTIONS.find(q => q.id === questionId);

  if (!question) {
    throw new Error("Question not found");
  }

  const results = await Promise.all(
    question.testCases.map(async (test, index) => {
      try {
        const execution = await executeTest(
          code,
          language,
          test.input
        );

        const actual = normalizeOutput(execution.output);
        const expected = normalizeOutput(test.expectedOutput);

        const passed =
          execution.status === "Accepted" &&
          actual === expected;

        return {
          testCase: index + 1,
          passed,
          expected: test.expectedOutput,
          actual: execution.output,
          error: execution.error,
          status: execution.status,
        };
      } catch (error) {
        return {
          testCase: index + 1,
          passed: false,
          expected: test.expectedOutput,
          actual: "",
          error:
            error instanceof Error
              ? error.message
              : "Execution error",
          status: "Execution Error",
        };
      }
    })
  );

  const passed = results.filter(r => r.passed).length;

  return {
    questionId,
    title: question.title,
    difficulty: question.difficulty,
    points: question.points,
    passed,
    total: results.length,
    score: Math.round(
      (passed / results.length) * question.points
    ),
    results,
  };
}