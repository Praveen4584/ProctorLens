"use client";

import { useState } from "react";

export default function Onboarding() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim()) {
      setError("Please enter your name and email.");
      return;
    }

    if (!consent) {
      setError("Please accept the assessment guidelines.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/sessions/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          consent,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to start assessment.");
      }

      sessionStorage.setItem("proctorlens_session", data.sessionId);
      sessionStorage.setItem("proctorlens_token", data.token);
      sessionStorage.setItem("proctorlens_expiresAt", String(data.expiresAt));
      sessionStorage.setItem("proctorlens_startedAt", String(data.startedAt));

      setSuccess(true);

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="onboarding-page">

      <nav className="onboarding-nav">
        <a href="/" className="logo">
          ◈ Proctor<span>Lens</span>
        </a>

        <span className="secure-label">🔒 Secure Assessment</span>
      </nav>

      <div className="onboarding-container">

        <div className="onboarding-heading">
          <div className="section-label">CANDIDATE REGISTRATION</div>

          <h1>
            Your assessment.<br />
            <span>Your opportunity.</span>
          </h1>

          <p>
            Complete your registration to enter the secure
            ProctorLens assessment environment.
          </p>
        </div>

        {!success ? (

          <form className="onboarding-card" onSubmit={handleStart}>

            <div className="form-heading">
              <h2>Candidate Details</h2>
              <p>Please provide your information below.</p>
            </div>

            <div className="form-group">
              <label>Full Name</label>

              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address</label>

              <input
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="guidelines">
              <h3>Assessment Guidelines</h3>

              <div>✓ Your assessment has a server-controlled timer.</div>
              <div>✓ Tab switching and focus changes are recorded.</div>
              <div>✓ Clipboard activity may be recorded.</div>
              <div>✓ Your code is saved when you submit.</div>
              <div>✓ Your session activity is available for review.</div>
            </div>

            <label className="consent-box">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />

              <span>
                I have read and understood the assessment guidelines.
                I consent to the disclosed session monitoring and
                recording of assessment activity.
              </span>
            </label>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="primary-button onboarding-submit"
              disabled={loading}
            >
              {loading ? "Creating Session..." : "Continue to Assessment →"}
            </button>

            <p className="form-footer">
              🔒 Your session is protected by ProctorLens.
            </p>

          </form>

        ) : (

          <div className="onboarding-card success-card">

            <div className="success-icon">✓</div>

            <h2>Registration Successful!</h2>

            <p>
              Your assessment session has been created successfully.
            </p>

            <div className="session-info">
              <span>Candidate</span>
              <strong>{name}</strong>

              <span>Email</span>
              <strong>{email}</strong>

              <span>Session Status</span>
              <strong className="active-status">● Active</strong>
            </div>

            <button
              className="primary-button onboarding-submit"
              onClick={() => window.location.href = "/workspace"}
            >
              Enter Assessment Workspace →
            </button>

          </div>

        )}

      </div>

      <footer className="onboarding-footer">
        © 2026 ProctorLens · Secure. Smart. Transparent Assessments.
      </footer>

    </main>
  );
}