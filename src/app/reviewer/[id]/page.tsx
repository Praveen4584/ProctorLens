"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function CandidateDetails() {
  const params = useParams();
  const id = params.id as string;

  const [candidate, setCandidate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDetails() {
      try {
        const response = await fetch(
          `/api/reviewer/sessions/${id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load details");
        }

        setCandidate(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDetails();
  }, [id]);

  if (loading) {
    return <main style={container}>Loading candidate details...</main>;
  }

  if (error) {
    return <main style={container}>Error: {error}</main>;
  }

  if (!candidate) {
    return <main style={container}>Candidate not found.</main>;
  }

  return (
    <main style={container}>
      <h1>Candidate Assessment Details</h1>

      <section style={card}>
        <h2>Candidate Information</h2>
        <p><b>Name:</b> {candidate.name}</p>
        <p><b>Email:</b> {candidate.email}</p>
        <p><b>Status:</b> {candidate.status}</p>
        <p><b>Score:</b> {candidate.score ?? "Not evaluated"}</p>
        <p>
          <b>Started:</b>{" "}
          {new Date(candidate.startedAt).toLocaleString()}
        </p>
        <p>
          <b>Submitted:</b>{" "}
          {candidate.submittedAt
            ? new Date(candidate.submittedAt).toLocaleString()
            : "Not submitted"}
        </p>
      </section>

      <section style={card}>
        <h2>Submitted Source Code</h2>
        <pre style={codeStyle}>
          {candidate.code || "No code submitted"}
        </pre>
      </section>

      <section style={card}>
        <h2>Integrity Flags</h2>
        {candidate.flagSummary?.length > 0 ? (
          candidate.flagSummary.map((flag: any, index: number) => (
            <p key={index}>
              ⚠️ {flag.message || flag.code || JSON.stringify(flag)}
            </p>
          ))
        ) : (
          <p>No integrity flags found.</p>
        )}
      </section>

      <section style={card}>
        <h2>Audit Log Events</h2>
        <pre style={codeStyle}>
          {JSON.stringify(candidate.events, null, 2)}
        </pre>
      </section>

      <section style={card}>
        <h2>Hash Chain Verification</h2>
        <pre style={codeStyle}>
          {JSON.stringify(candidate.chain, null, 2)}
        </pre>
      </section>

      <button
        onClick={() => window.location.href = "/reviewer"}
        style={buttonStyle}
      >
        ← Back to Dashboard
      </button>
    </main>
  );
}

const container: React.CSSProperties = {
  minHeight: "100vh",
  background: "#0f172a",
  color: "white",
  padding: "40px"
};

const card: React.CSSProperties = {
  background: "#1e293b",
  padding: "25px",
  borderRadius: "12px",
  marginTop: "25px",
  overflowX: "auto"
};

const codeStyle: React.CSSProperties = {
  background: "#0f172a",
  padding: "15px",
  borderRadius: "8px",
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere"
};

const buttonStyle: React.CSSProperties = {
  background: "#6366f1",
  color: "white",
  border: "none",
  padding: "12px 20px",
  borderRadius: "8px",
  cursor: "pointer",
  marginTop: "25px"
};