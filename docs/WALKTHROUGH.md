# 🛡️ ProctorLens — Application Walkthrough

## 1. Introduction

ProctorLens is a web-based coding assessment platform with browser activity monitoring and tamper-evident audit logging.

This walkthrough demonstrates the two primary application experiences:

1. Candidate assessment workflow.
2. Reviewer dashboard and assessment verification.

---

## 2. Candidate Workflow

### Step 1: Landing Page

The candidate opens the ProctorLens application and accesses the assessment entry point.

**What to observe:**
- Application landing page.
- Assessment introduction.
- Start Secure Assessment button.

📸 Screenshot: `screenshots/01-landing-page.png`

### Step 2: Start Secure Assessment

The candidate clicks the start button to initialize an assessment session.

The application creates a session and initializes the assessment timer.

📸 Screenshot: `screenshots/02-assessment-start.png`

### Step 3: Coding Workspace

The candidate enters the coding workspace.

The workspace provides:
- Five coding questions.
- Programming language selection.
- Code editor.
- Assessment timer.
- Run Tests functionality.
- Assessment submission.

📸 Screenshot: `screenshots/03-coding-workspace.png`

### Step 4: Multi-Language Code Execution

Candidates can select from:

- Python
- Java
- C
- C++
- JavaScript

The application sends code to the backend, which integrates with Judge0 for execution.

The returned output is compared with predefined expected outputs.

📸 Screenshot: `screenshots/04-code-execution.png`

### Step 5: Assessment Monitoring

During the assessment, selected browser activity events are recorded.

Examples include:
- Tab focus changes.
- Window blur and focus.
- Paste attempts.
- Fullscreen exit.
- Other configured assessment events.

These events are synchronized with the backend for reviewer inspection.

📸 Screenshot: `screenshots/05-monitoring.png`

### Step 6: Submit Assessment

The candidate submits the completed assessment.

The backend evaluates submitted answers and calculates the final score.

The result includes question-wise evaluation information.

📸 Screenshot: `screenshots/06-submission-result.png`

---

## 3. Reviewer Workflow

### Step 7: Reviewer Dashboard

The reviewer opens the reviewer dashboard.

The dashboard displays available assessment records.

📸 Screenshot: `screenshots/07-reviewer-dashboard.png`

### Step 8: Candidate Assessment Report

The reviewer selects an assessment to inspect its details.

The report provides:
- Candidate information.
- Assessment status.
- Final score.
- Submitted code.
- Question-wise evaluation results.

📸 Screenshot: `screenshots/08-candidate-report.png`

### Step 9: Integrity Events and Audit Verification

The reviewer can inspect recorded assessment events and integrity flags.

The application also provides hash-chain verification to help identify changes to the recorded audit sequence.

📸 Screenshot: `screenshots/09-audit-verification.png`

---

## 4. End-to-End Workflow

```text
             CANDIDATE
                 |
                 v
          Open ProctorLens
                 |
                 v
       Start Secure Assessment
                 |
                 v
        Create Assessment Session
                 |
                 v
          Coding Workspace
                 |
          +------+------+
          |             |
          v             v
      Write Code    Monitor Events
          |             |
          v             |
      Run Tests         |
          |             |
          +------+------+
                 |
                 v
         Submit Assessment
                 |
                 v
         Evaluate Answers
                 |
                 v
          Store Results
                 |
                 v
             REVIEWER
                 |
                 v
         Reviewer Dashboard
                 |
                 v
        Candidate Assessment
                 |
                 v
       Inspect Code and Score
                 |
                 v
       Review Audit Information
                 |
                 v
        Verify Hash Chain
```

---

## 5. Key Technical Highlights

| Component | Implementation |
|---|---|
| Frontend | Next.js and React |
| Programming Language | TypeScript |
| Code Execution | Judge0 |
| Supported Languages | Python, Java, C, C++, JavaScript |
| Assessment Evaluation | Automated test-case comparison |
| Monitoring | Browser activity event logging |
| Audit Integrity | Hash-chain verification |
| Testing | Vitest and Playwright |

---

## 6. Important Implementation Notes

- Browser monitoring records selected activity signals and does not guarantee complete prevention of cheating.
- Code execution relies on the configured Judge0 service.
- The current session repository uses in-memory storage.
- Persistent database storage is a planned production enhancement.

---

## 7. Conclusion

ProctorLens demonstrates an integrated online coding assessment workflow, combining multi-language code execution, automated evaluation, browser activity monitoring, reviewer reporting, and tamper-evident audit verification.

The application is designed to improve transparency and provide reviewers with additional information when evaluating online coding assessments.
