"use client";

import { useEffect, useState } from "react";

type Candidate = {
  id: string;
  name: string;
  email: string;
  status: string;
  score: number | null;
  startedAt: number;
  flagCount: number;
};

export default function ReviewerDashboard() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchCandidates() {
      try {
        const response = await fetch("/api/reviewer/sessions");

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load candidates");
        }

        setCandidates(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchCandidates();
  }, []);

  return (
    <main style={{
      minHeight: "100vh",
      background: "#0f172a",
      color: "white",
      padding: "40px"
    }}>

      <h1 style={{ fontSize: "30px", marginBottom: "10px" }}>
        ProctorLens Reviewer Dashboard
      </h1>

      <p style={{ color: "#94a3b8", marginBottom: "35px" }}>
        Monitor candidates and review assessment activity.
      </p>

      <div style={{
        background: "#1e293b",
        padding: "25px",
        borderRadius: "12px"
      }}>

        <h2 style={{ marginBottom: "20px" }}>
          Candidate Assessments
        </h2>

        {loading && <p>Loading candidates...</p>}

        {error && (
          <p style={{ color: "#f87171" }}>{error}</p>
        )}

        {!loading && !error && candidates.length === 0 && (
          <p>No candidates found.</p>
        )}

        {!loading && candidates.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left"
            }}>

              <thead>
                <tr style={{ color: "#a5b4fc" }}>
                  <th style={{ padding: "15px" }}>Candidate</th>
                  <th style={{ padding: "15px" }}>Email</th>
                  <th style={{ padding: "15px" }}>Status</th>
                  <th style={{ padding: "15px" }}>Score</th>
                  <th style={{ padding: "15px" }}>Flags</th>
                  <th style={{ padding: "15px" }}>Action</th>
                </tr>
              </thead>

              <tbody>
                {candidates.map((candidate) => (
                  <tr
                    key={candidate.id}
                    style={{ borderTop: "1px solid #334155" }}
                  >
                    <td style={{ padding: "15px" }}>
                      {candidate.name}
                    </td>

                    <td style={{ padding: "15px" }}>
                      {candidate.email}
                    </td>

                    <td style={{ padding: "15px" }}>
                      {candidate.status}
                    </td>

                    <td style={{ padding: "15px" }}>
                      {candidate.score ?? "Not evaluated"}
                    </td>

                    <td style={{ padding: "15px" }}>
                      {candidate.flagCount}
                    </td>

                    <td style={{ padding: "15px" }}>
                      <button
                        onClick={() =>
                          window.location.href =
                            `/reviewer/${candidate.id}`
                        }
                        style={{
                          background: "#6366f1",
                          color: "white",
                          border: "none",
                          padding: "9px 15px",
                          borderRadius: "6px",
                          cursor: "pointer"
                        }}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>
    </main>
  );
}