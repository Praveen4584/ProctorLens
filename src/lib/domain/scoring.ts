export function evaluateSubmission(code: string) {
  const checks = [
    {
      name: "Array declaration",
      points: 30,
      passed:
        /(?:let|const|var)\s+\w+\s*=\s*\[/.test(code) ||
        /(?:int|float|double)\s+\w+\s*\[\s*\]/.test(code) ||
        /list\s*\(/.test(code),
    },
    {
      name: "Sum calculation logic",
      points: 40,
      passed:
        /\.reduce\s*\(/.test(code) ||
        /\b(sum|total)\s*\+=/.test(code) ||
        /\b(sum|total)\s*=\s*(sum|total)\s*\+/.test(code) ||
        /for\s*\(/.test(code) ||
        /for\s+\w+\s+in\s+/.test(code),
    },
    {
      name: "Output statement",
      points: 30,
      passed:
        /console\.log\s*\(/.test(code) ||
        /print\s*\(/.test(code) ||
        /System\.out\.print/.test(code),
    },
  ];

  const score = checks.reduce(
    (total, check) => total + (check.passed ? check.points : 0),
    0
  );

  return {
    score,
    checks,
    message:
      score === 100
        ? "All code-quality checks passed."
        : "Some code-quality checks are missing.",
  };
}