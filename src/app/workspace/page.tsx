"use client";

import { useEffect, useRef, useState } from "react";
import {
  QUESTIONS,
  LANGUAGES,
  type Language,
} from "../../lib/domain/scoring";

type AssessmentEvent = {
  type: "blur" | "focus" | "paste" | "snapshot" | "fullscreen_exit";
  clientTs: number;
  data?: { length?: number; code?: string };
};

type Answer = {
  code: string;
  language: Language;
};

type TestResult = {
  testCase: number;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
  status?: string;
};

type QuestionResult = {
  questionId: number;
  title: string;
  passed: number;
  total: number;
  score: number;
  points: number;
  results: TestResult[];
};

const starterCode = (language: Language, title: string) => {
  const comment = `// ${title}: Write your solution below`;

  const templates: Record<Language, string> = {
    javascript: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);

// ${title}
// Write your solution here

`,
    python: `# ${title}
import sys

data = list(map(int, sys.stdin.read().split()))

# Write your solution here

`,
    java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        // ${title}
        // Write your solution here

    }
}`,
    c: `#include <stdio.h>
#include <stdlib.h>

int main() {
    // ${title}
    // Write your solution here

    return 0;
}`,
    cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    // ${title}
    // Write your solution here

    return 0;
}`,
  };

  return templates[language] || comment;
};

export default function Workspace() {
  const [activeQuestion, setActiveQuestion] = useState(1);

  const [answers, setAnswers] = useState<Record<number, Answer>>(() =>
    Object.fromEntries(
      QUESTIONS.map((q) => [
        q.id,
        {
          code: starterCode("javascript", q.title),
          language: "javascript",
        },
      ])
    )
  );

  const [timeLeft, setTimeLeft] = useState(0);
  const [status, setStatus] = useState("Loading session...");
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState("");

  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);

  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenWarning, setFullscreenWarning] = useState("");

  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [totalScore, setTotalScore] = useState<number | null>(null);
  const [finalResults, setFinalResults] = useState<QuestionResult[]>([]);

  const token = useRef("");
  const expiresAt = useRef(0);
  const queue = useRef<AssessmentEvent[]>([]);
  const fullscreenWasActive = useRef(false);
  const submissionStarted = useRef(false);
  const answersRef = useRef(answers);

  const question = QUESTIONS.find((q) => q.id === activeQuestion)!;
  const currentAnswer = answers[activeQuestion];
  const code = currentAnswer.code;
  const language = currentAnswer.language;

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  function updateCode(value: string) {
    setAnswers((previous) => {
      const updated = {
        ...previous,
        [activeQuestion]: {
          ...previous[activeQuestion],
          code: value,
        },
      };

      answersRef.current = updated;
      return updated;
    });

    setOutput("");
    setTestResults([]);
  }

  function changeLanguage(newLanguage: Language) {
    setAnswers((previous) => {
      const updated = {
        ...previous,
        [activeQuestion]: {
          language: newLanguage,
          code: starterCode(newLanguage, question.title),
        },
      };

      answersRef.current = updated;
      return updated;
    });

    setOutput("Language changed. Write your solution in the selected language.");
    setTestResults([]);
  }

  useEffect(() => {
    async function initialize() {
      const savedToken = sessionStorage.getItem("proctorlens_token");
      const savedExpiry = sessionStorage.getItem("proctorlens_expiresAt");

      if (!savedToken || !savedExpiry) {
        setStatus("No active session found.");
        return;
      }

      token.current = savedToken;
      expiresAt.current = Number(savedExpiry);

      try {
        const response = await fetch("/api/sessions/status", {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session validation failed.");
        }

        if (data.status !== "in_progress") {
          setStatus("This assessment session is no longer active.");
          return;
        }

        setStatus("Assessment in progress");
        setReady(true);

        setTimeLeft(
          Math.max(
            0,
            Math.floor((Number(savedExpiry) - Date.now()) / 1000)
          )
        );
      } catch (error) {
        setStatus(
          error instanceof Error ? error.message : "Unable to load session."
        );
      }
    }

    initialize();
  }, []);

  function recordEvent(event: AssessmentEvent) {
    queue.current.push(event);
    setPending(queue.current.length);
  }

  async function flushEvents() {
    if (!token.current || queue.current.length === 0) return;

    const batch = [...queue.current];

    const response = await fetch("/api/sessions/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token.current}`,
      },
      body: JSON.stringify({ events: batch }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || data.error || `Event sync failed: ${response.status}`
      );
    }

    queue.current.splice(0, batch.length);
    setPending(queue.current.length);
  }

  useEffect(() => {
    if (!ready || !started) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor((expiresAt.current - Date.now()) / 1000)
      );

      setTimeLeft(remaining);

      if (remaining === 0 && !submissionStarted.current) {
        setStatus("Assessment time has expired.");
        void submitAssessment(true);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [ready, started]);

  useEffect(() => {
    if (!ready || !started) return;

    const handleBlur = () =>
      recordEvent({ type: "blur", clientTs: Date.now() });

    const handleFocus = () =>
      recordEvent({ type: "focus", clientTs: Date.now() });

    const handlePaste = (event: ClipboardEvent) =>
      recordEvent({
        type: "paste",
        clientTs: Date.now(),
        data: {
          length: event.clipboardData?.getData("text").length || 0,
        },
      });

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("paste", handlePaste);

    const snapshotInterval = setInterval(() => {
      recordEvent({
        type: "snapshot",
        clientTs: Date.now(),
        data: {
          code: answersRef.current[activeQuestion]?.code || "",
        },
      });
    }, 30000);

    const syncInterval = setInterval(() => {
      flushEvents().catch(console.error);
    }, 5000);

    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("paste", handlePaste);
      clearInterval(snapshotInterval);
      clearInterval(syncInterval);
    };
  }, [ready, started, activeQuestion]);

  useEffect(() => {
    if (!started) return;

    const handleFullscreenChange = () => {
      const active = !!document.fullscreenElement;

      if (fullscreenWasActive.current && !active) {
        setFullscreenWarning(
          "SECURITY VIOLATION: Fullscreen exited! Assessment is being submitted."
        );

        recordEvent({
          type: "fullscreen_exit",
          clientTs: Date.now(),
        });

        setStatus("Fullscreen violation detected. Auto-submitting assessment...");
        void submitAssessment(true);
      }

      fullscreenWasActive.current = active;
      setIsFullscreen(active);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () =>
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
  }, [started]);

  useEffect(() => {
    if (!started) return;

    const preventClipboard = (e: ClipboardEvent) => e.preventDefault();
    const preventContextMenu = (e: MouseEvent) => e.preventDefault();

    const preventShortcuts = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        ["c", "v", "x", "a"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener("copy", preventClipboard);
    document.addEventListener("cut", preventClipboard);
    document.addEventListener("paste", preventClipboard);
    document.addEventListener("contextmenu", preventContextMenu);
    document.addEventListener("keydown", preventShortcuts);

    return () => {
      document.removeEventListener("copy", preventClipboard);
      document.removeEventListener("cut", preventClipboard);
      document.removeEventListener("paste", preventClipboard);
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("keydown", preventShortcuts);
    };
  }, [started]);

  async function startSecureAssessment() {
    try {
      await document.documentElement.requestFullscreen();

      fullscreenWasActive.current = true;
      setIsFullscreen(true);
      setFullscreenWarning("");
      setStarted(true);
      setStatus("Secure assessment started");
    } catch {
      setFullscreenWarning(
        "Fullscreen permission is required to start the assessment. Please try again."
      );
    }
  }

  async function submitAssessment(autoSubmit = false) {
    if (submissionStarted.current) return;

    if (
      !autoSubmit &&
      !window.confirm("Are you sure you want to submit your assessment?")
    ) {
      return;
    }

    submissionStarted.current = true;

    try {
      setSubmitting(true);
      setMessage(
        autoSubmit
          ? "Time is up. Submitting your assessment..."
          : "Synchronizing activity..."
      );

      try {
        await flushEvents();
      } catch (error) {
        console.error("Event synchronization failed:", error);
      }

      const finalAnswers = QUESTIONS.map((q) => ({
        questionId: q.id,
        code: answersRef.current[q.id]?.code || "",
        language: answersRef.current[q.id]?.language || "javascript",
      }));

      const response = await fetch("/api/sessions/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.current}`,
        },
        body: JSON.stringify({ answers: finalAnswers }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Submission failed.");
      }

      setTotalScore(data.score);
      setFinalResults(data.questionResults || []);
      setStatus("Assessment submitted successfully.");

      setMessage(
        `Assessment submitted! Your score: ${data.score}/${data.maxScore}. ${
          data.late ? "Your submission was recorded as late." : "Your submission was saved successfully."
        }`
      );

      sessionStorage.removeItem("proctorlens_token");
      sessionStorage.removeItem("proctorlens_session");
      sessionStorage.removeItem("proctorlens_expiresAt");

      token.current = "";
      queue.current = [];
      setPending(0);
      setReady(false);

      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
    } catch (error) {
      submissionStarted.current = false;
      setMessage(
        error instanceof Error ? error.message : "Submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function runCode() {
    if (!code.trim()) {
      setOutput("Please write your solution first.");
      return;
    }

    setIsRunning(true);
    setOutput("Running test cases...");
    setTestResults([]);

    try {
      const response = await fetch("/api/code/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.current}`,
        },
        body: JSON.stringify({
          questionId: activeQuestion,
          code,
          language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Execution failed.");
      }

      const results: TestResult[] = data.results || [];
      setTestResults(results);

      const passed = results.filter((result) => result.passed).length;

      setOutput(`${passed}/${results.length} test cases passed.`);
    } catch (error) {
      setOutput(
        error instanceof Error ? error.message : "Code execution failed."
      );
    } finally {
      setIsRunning(false);
    }
  }

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  }

  if (!ready) {
    return (
      <main className="workspace">
        <div className="question-panel">
          <h2>{status}</h2>

          {status === "No active session found." && (
            <a href="/onboarding">Register for an assessment</a>
          )}

          {totalScore !== null && (
            <div className="monitor-note">
              <h2>Assessment Result</h2>
              <h1>
                {totalScore}/
                {QUESTIONS.reduce((sum, q) => sum + q.points, 0)}
              </h1>

              <h3>Question-wise Results</h3>

              {finalResults.map((result) => (
                <div key={result.questionId}>
                  <strong>{result.title}</strong>
                  <p>
                    {result.passed}/{result.total} test cases passed —{" "}
                    {result.score}/{result.points} marks
                  </p>
                </div>
              ))}
            </div>
          )}

          {message && <p>{message}</p>}
        </div>
      </main>
    );
  }

  if (!started) {
    return (
      <main className="workspace">
        <div
          className="question-panel"
          style={{
            maxWidth: "650px",
            margin: "100px auto",
            textAlign: "center",
            padding: "40px",
          }}
        >
          <h1>◈ ProctorLens Secure Assessment</h1>
          <h2>Ready to begin?</h2>

          <p>
            Your assessment will start in fullscreen mode. Your activity will
            be monitored during the examination.
          </p>

          <ul style={{ textAlign: "left", lineHeight: "2" }}>
            <li>Five programming questions.</li>
            <li>60-minute assessment.</li>
            <li>Fullscreen mode is required.</li>
            <li>Copy, cut and paste are disabled.</li>
            <li>Tab switching is monitored.</li>
            <li>Five programming languages supported.</li>
            <li>Total marks: 100.</li>
          </ul>

          <button
            className="primary-button"
            onClick={startSecureAssessment}
            style={{ marginTop: "25px", padding: "15px 30px" }}
          >
            🔒 Start Secure Assessment
          </button>

          {fullscreenWarning && (
            <p style={{ color: "red", marginTop: "15px" }}>
              {fullscreenWarning}
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="workspace">
      <header className="workspace-header">
        <a href="/" className="logo">
          ◈ Proctor<span>Lens</span>
        </a>

        <div className="workspace-header-right">
          <span className="active-status">
            {isFullscreen ? "🔒 Secure Fullscreen Active" : "⚠️ Fullscreen Exited"}
          </span>

          <span className="active-status">● Assessment Active</span>
          <span className="timer">⏱ {formatTime(timeLeft)}</span>
        </div>
      </header>

      <div className="workspace-layout">
        {fullscreenWarning && (
          <div
            style={{
              background: "#7f1d1d",
              color: "white",
              padding: "12px",
              borderRadius: "8px",
              margin: "10px 0",
            }}
          >
            ⚠️ {fullscreenWarning}
          </div>
        )}

        <section className="question-panel">
          <div className="section-label">TECHNICAL ASSESSMENT</div>

          <h1>Programming Challenge</h1>
          <p>Solve all five programming questions.</p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              margin: "20px 0",
            }}
          >
            {QUESTIONS.map((q) => (
              <button
                key={q.id}
                onClick={() => {
                  setActiveQuestion(q.id);
                  setOutput("");
                  setTestResults([]);
                }}
                disabled={submitting}
                style={{
                  padding: "10px 15px",
                  borderRadius: "8px",
                  border: "1px solid #64748b",
                  cursor: "pointer",
                  background:
                    activeQuestion === q.id ? "#2563eb" : "#1e293b",
                  color: "white",
                }}
              >
                Q{q.id}
                {answers[q.id].code !==
                starterCode(answers[q.id].language, q.title)
                  ? " ✓"
                  : ""}
              </button>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <h2>
              Question {question.id} of {QUESTIONS.length}
            </h2>

            <span
              style={{
                background:
                  question.difficulty === "Easy"
                    ? "#166534"
                    : question.difficulty === "Medium"
                    ? "#92400e"
                    : "#991b1b",
                color: "white",
                padding: "6px 12px",
                borderRadius: "20px",
              }}
            >
              {question.difficulty}
            </span>
          </div>

          <h3>{question.title}</h3>
          <p>{question.description}</p>

          <h3>Example</h3>

          <div className="example-box">
            <pre style={{ whiteSpace: "pre-wrap" }}>
              {question.examples}
            </pre>
          </div>

          <h3>Test Cases</h3>
          <p>
            Your solution will be checked against {question.testCases.length}{" "}
            test cases.
          </p>

          <h3>Instructions</h3>
          <ul>
            <li>Choose any one of the five supported languages.</li>
            <li>Read input from standard input (stdin).</li>
            <li>Print your answer to standard output (stdout).</li>
            <li>Complete all five questions.</li>
            <li>Submit before the timer expires.</li>
          </ul>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "25px",
              gap: "10px",
            }}
          >
            <button
              className="primary-button"
              disabled={activeQuestion === 1 || submitting}
              onClick={() => {
                setActiveQuestion((previous) => previous - 1);
                setOutput("");
                setTestResults([]);
              }}
            >
              ← Previous
            </button>

            <button
              className="primary-button"
              disabled={
                activeQuestion === QUESTIONS.length || submitting
              }
              onClick={() => {
                setActiveQuestion((previous) => previous + 1);
                setOutput("");
                setTestResults([]);
              }}
            >
              Next Question →
            </button>
          </div>
        </section>

        <section className="editor-panel">
          <div className="editor-toolbar">
            <div>
              <h3>Code Editor</h3>
              <span>Write your solution for Question {activeQuestion}</span>
            </div>

            <select
              value={language}
              onChange={(e) => changeLanguage(e.target.value as Language)}
              disabled={submitting}
            >
              {LANGUAGES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => updateCode(e.target.value)}
            placeholder="Write your solution here..."
            spellCheck={false}
            disabled={submitting}
          />

          <div className="editor-actions">
            <span>Language: {language.toUpperCase()}</span>

            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <button
                className="primary-button"
                onClick={runCode}
                disabled={isRunning || submitting}
              >
                {isRunning ? "Running..." : "▶ Run Tests"}
              </button>

              <button
                className="primary-button"
                onClick={() => submitAssessment(false)}
                disabled={submitting || timeLeft === 0}
              >
                {submitting ? "Submitting..." : "Submit Assessment →"}
              </button>
            </div>
          </div>

          {output && (
            <div className="monitor-note">
              <h3>Execution Results</h3>
              <p>{output}</p>

              {testResults.map((result) => (
                <div
                  key={result.testCase}
                  style={{
                    padding: "10px",
                    margin: "8px 0",
                    borderRadius: "6px",
                    background: result.passed ? "#14532d" : "#7f1d1d",
                    color: "white",
                  }}
                >
                  <strong>
                    Test Case {result.testCase}:{" "}
                    {result.passed ? "PASSED ✓" : "FAILED ✗"}
                  </strong>

                  <p>Expected: {result.expected}</p>
                  <p>Actual: {result.actual}</p>

                  {result.error && <p>Error: {result.error}</p>}
                  {result.status && <p>Status: {result.status}</p>}
                </div>
              ))}
            </div>
          )}

          {message && <div className="monitor-note">{message}</div>}
        </section>

        <aside className="monitor-panel">
          <h3>Integrity Monitor</h3>

          <div className="monitor-item">
            <span>Session Status</span>
            <strong>Active</strong>
          </div>

          <div className="monitor-item">
            <span>Time Remaining</span>
            <strong>{formatTime(timeLeft)}</strong>
          </div>

          <div className="monitor-item">
            <span>Pending Events</span>
            <strong>{pending}</strong>
          </div>

          <div className="monitor-item">
            <span>Questions</span>
            <strong>{QUESTIONS.length}</strong>
          </div>

          <div className="monitor-item">
            <span>Current Question</span>
            <strong>
              {activeQuestion}/{QUESTIONS.length}
            </strong>
          </div>

          <div className="monitor-item">
            <span>Completed</span>
            <strong>
              {
                QUESTIONS.filter(
                  (q) =>
                    answers[q.id].code !==
                    starterCode(answers[q.id].language, q.title)
                ).length
              }
              /{QUESTIONS.length}
            </strong>
          </div>

          <div className="monitor-note">
            Your assessment activity is recorded transparently for integrity
            review.
          </div>
        </aside>
      </div>
    </main>
  );
}