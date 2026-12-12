"use client";

import { useState } from "react";

export default function Onboarding() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/sessions/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, consent }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      sessionStorage.setItem("proctorlens_session", data.sessionId);
      sessionStorage.setItem("proctorlens_token", data.token);
      sessionStorage.setItem("proctorlens_expiresAt", String(data.expiresAt));
      sessionStorage.setItem("proctorlens_startedAt", String(data.startedAt));

      window.location.href = "/workspace";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0f172a",
      color: "white",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "30px"
    }}>
      <form
        onSubmit={handleRegister}
        style={{
          width: "100%",
          maxWidth: "450px",
          background: "#1e293b",
          padding: "35px",
          borderRadius: "15px"
        }}
      >
        <h1 style={{ fontSize: "30px", marginBottom: "10px" }}>
          ProctorLens
        </h1>

        <p style={{ color: "#94a3b8", marginBottom: "25px" }}>
          Candidate Registration
        </p>

        <label>Full Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Enter your name"
          style={inputStyle}
        />

        <label>Email Address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Enter your email"
          style={inputStyle}
        />

        <label style={{ display: "flex", gap: "10px", margin: "20px 0" }}>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          I agree to the assessment monitoring and integrity policy.
        </label>

        {error && (
          <p style={{ color: "#f87171", marginBottom: "15px" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "14px",
            background: "#6366f1",
            color: "white",
            border: "none",
            borderRadius: "8px",
            fontSize: "16px",
            fontWeight: "bold",
            cursor: "pointer"
          }}
        >
          {loading ? "Registering..." : "Start Assessment"}
        </button>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "12px",
  marginTop: "8px",
  marginBottom: "20px",
  borderRadius: "7px",
  border: "1px solid #475569",
  background: "#0f172a",
  color: "white",
  boxSizing: "border-box"
};