"use client";

import { useEffect, useRef, useState } from "react";

type AssessmentEvent = {
  type: "blur" | "focus" | "paste" | "snapshot" | "fullscreen_exit";
  clientTs: number;
  data?: {
    length?: number;
    code?: string;
  };
};

export default function Workspace() {
  const [code, setCode] = useState(
    "# Write your solution here\n\n"
  );

  const [language, setLanguage] = useState("python");
  const [timeLeft, setTimeLeft] = useState(0);
  const [status, setStatus] = useState("Loading session...");
  const [pending, setPending] = useState(0);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenWarning, setFullscreenWarning] = useState("");

  const token = useRef("");
  const expiresAt = useRef(0);
  const queue = useRef<AssessmentEvent[]>([]);
  const fullscreenWasActive = useRef(false);
  const submissionStarted = useRef(false);

  // Load and validate the session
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
      } catch (error) {
        setStatus(
          error instanceof Error ? error.message : "Unable to load session."
        );
      }
    }

    initialize();
  }, []);

  // Add an event to the monitoring queue
  function recordEvent(event: AssessmentEvent) {
    queue.current.push(event);
    setPending(queue.current.length);
  }

  // Send events to the server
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

  // Assessment timer
  useEffect(() => {
    if (!ready) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor((expiresAt.current - Date.now()) / 1000)
      );

      setTimeLeft(remaining);

      if (remaining === 0) {
        setStatus("Assessment time has expired.");

        if (token.current && !submissionStarted.current) {
          void submitAssessment(true);
        }
      }
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [ready]);

  // Monitor browser focus, paste and snapshots
  useEffect(() => {
    if (!ready) return;

    const handleBlur = () => {
      recordEvent({
        type: "blur",
        clientTs: Date.now(),
      });
    };

    const handleFocus = () => {
      recordEvent({
        type: "focus",
        clientTs: Date.now(),
      });
    };

    const handlePaste = (event: ClipboardEvent) => {
      recordEvent({
        type: "paste",
        clientTs: Date.now(),
        data: {
          length: event.clipboardData?.getData("text").length || 0,
        },
      });
    };

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("paste", handlePaste);

    const snapshotInterval = setInterval(() => {
      recordEvent({
        type: "snapshot",
        clientTs: Date.now(),
        data: {
          code: code,
        },
      });
    }, 30000);

    const syncInterval = setInterval(() => {
      flushEvents().catch((error) => {
        console.error("Event sync failed:", error);
      });
    }, 5000);

    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("paste", handlePaste);

      clearInterval(snapshotInterval);
      clearInterval(syncInterval);
    };
  }, [ready, code]);

  // Monitor full-screen activity
  useEffect(() => {
    if (!ready) return;

    const handleFullscreenChange = () => {
      const active = !!document.fullscreenElement;

      if (fullscreenWasActive.current && !active) {
        console.log("FULLSCREEN EXIT DETECTED");

        setFullscreenWarning("Warning: You exited full-screen mode!");

        recordEvent({
          type: "fullscreen_exit",
          clientTs: Date.now(),
        });

        console.log("EVENT QUEUE:", queue.current);

        void flushEvents().catch((error) => {
          console.error("Fullscreen event sync failed:", error);
        });
      }

      fullscreenWasActive.current = active;
      setIsFullscreen(active);

      if (active) {
        setFullscreenWarning("");
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [ready]);

  // Submit assessment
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

      // Synchronize events before submission
      try {
        await flushEvents();
      } catch (error) {
        console.error("Event synchronization failed:", error);
      }

      const response = await fetch("/api/sessions/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.current}`,
        },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Submission failed.");
      }

      setStatus("Assessment submitted successfully.");

      setMessage(
        data.late
          ? "Your submission was recorded as late."
          : "Your submission has been saved successfully."
      );

      sessionStorage.removeItem("proctorlens_token");
      sessionStorage.removeItem("proctorlens_session");

      token.current = "";
      queue.current = [];
      setPending(0);
      setReady(false);

    } catch (error) {
      submissionStarted.current = false;

      setMessage(
        error instanceof Error ? error.message : "Submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit() {
    await submitAssessment(false);
  }

  // Run JavaScript code
  async function runCode() {
    if (language !== "javascript") {
      setOutput(
        "Currently, code execution is available for JavaScript only. More languages will be added next."
      );
      return;
    }

    setIsRunning(true);
    setOutput("Running your code...");

    const iframe = document.createElement("iframe");

    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.display = "none";

    const cleanup = () => {
      window.removeEventListener("message", handleMessage);
      clearTimeout(timeout);
      iframe.remove();
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;

      cleanup();
      setOutput(event.data.output);
      setIsRunning(false);
    };

    window.addEventListener("message", handleMessage);

    const timeout = window.setTimeout(() => {
      cleanup();
      setOutput("Execution timed out. Check your code for an infinite loop.");
      setIsRunning(false);
    }, 3000);

    const safeCode = JSON.stringify(code);

    iframe.srcdoc = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta
            http-equiv="Content-Security-Policy"
            content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; connect-src 'none';"
          />
        </head>
        <body>
          <script>
            const candidateCode = ${safeCode};
            const logs = [];

            const safeConsole = {
              log: (...args) => {
                logs.push(args.map(value => {
                  if (typeof value === "object") {
                    return JSON.stringify(value);
                  }
                  return String(value);
                }).join(" "));
              },
              error: (...args) => {
                logs.push("ERROR: " + args.join(" "));
              }
            };

            try {
              const result = new Function(
                "console",
                candidateCode
              )(safeConsole);

              if (result !== undefined) {
                logs.push(String(result));
              }

              parent.postMessage({
                output: logs.join("\\n") || "Code executed successfully. No output."
              }, "*");

            } catch (error) {
              parent.postMessage({
                output: "Error: " + error.message
              }, "*");
            }
          </script>
        </body>
      </html>
    `;

    document.body.appendChild(iframe);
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
          <button
            onClick={async () => {
              try {
                await document.documentElement.requestFullscreen();
              } catch {
                setFullscreenWarning("Unable to enter full-screen mode.");
              }
            }}
          >
            Enter Full Screen
          </button>

          <span className="active-status">● Assessment Active</span>

          <span className="timer">
            ⏱ {formatTime(timeLeft)}
          </span>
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

          <div className="section-label">
            TECHNICAL ASSESSMENT
          </div>

          <h1>Programming Challenge</h1>

          <p>
            Write a program to calculate the sum of all elements
            present in an array.
          </p>

          <h3>Example</h3>

          <div className="example-box">
            <p>Input: [10, 20, 30, 40]</p>
            <p>Output: 100</p>
          </div>

          <h3>Instructions</h3>

          <ul>
            <li>Write clean and readable code.</li>
            <li>Select your preferred programming language.</li>
            <li>Save your solution by submitting before the timer ends.</li>
            <li>Avoid switching tabs during the assessment.</li>
          </ul>

        </section>

        <section className="editor-panel">

          <div className="editor-toolbar">

            <div>
              <h3>Code Editor</h3>
              <span>Write your solution below</span>
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
            </select>

          </div>

          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Write your code here..."
            spellCheck={false}
            disabled={submitting}
          />

          <div className="editor-actions">

            <span>
              Language: {language.toUpperCase()}
            </span>

            <div style={{ display: "flex", gap: "12px" }}>

              <button
                className="primary-button"
                onClick={runCode}
                disabled={isRunning || submitting}
              >
                {isRunning ? "Running..." : "▶ Run Code"}
              </button>

              <button
                className="primary-button"
                onClick={handleSubmit}
                disabled={submitting || timeLeft === 0}
              >
                {submitting ? "Submitting..." : "Submit Assessment →"}
              </button>

            </div>

          </div>

          {output && (
            <div className="monitor-note">
              <h3>Execution Output</h3>
              <pre style={{ whiteSpace: "pre-wrap" }}>
                {output}
              </pre>
            </div>
          )}

          {message && (
            <div className="monitor-note">
              {message}
            </div>
          )}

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

          <div className="monitor-note">
            Your assessment activity is recorded transparently
            for integrity review.
          </div>

        </aside>

      </div>

    </main>
  );
}