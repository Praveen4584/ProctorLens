# 🛡️ ProctorLens

### Secure Online Coding Assessments with Tamper-Evident Proctoring

\<p align="center">   \<strong>A coding assessment platform designed to make online evaluations more secure, transparent, and verifiable.\</strong> \</p>

\<p align="center">   \<a href="YOUR_LIVE_DEMO_URL">🚀 Live Demo\</a> •   \<a href="[https://github.com/Praveen4584/ProctorLens](https://github.com/Praveen4584/ProctorLens)">💻 Source Code\</a> •   \<a href="docs/WALKTHROUGH.md">📖 Application Walkthrough\</a> \</p>

## 🎥 Project Demo

Watch the 2-minute video walkthrough to see ProctorLens in action, covering the complete candidate assessment workflow and reviewer dashboard.

▶️ **[Watch ProctorLens Demo Video](https://drive.google.com/file/d/1Bmrzn_3E7q6WXh9yGe53T0eymAQBaZH-/view?usp=sharing)**

---

## 📌 Overview

**ProctorLens** is a web-based proctored coding assessment application that enables candidates to solve programming challenges in a monitored environment while allowing reviewers to evaluate submissions and inspect assessment activity.

The platform combines multi-language code execution, automated test-case evaluation, browser activity monitoring, and tamper-evident audit logging into one assessment workflow.

## ✨ Key Features

### 👨‍💻 Candidate Workspace

- Secure assessment initiation.
- Five programming challenges.
- Support for Python, Java, C, C++, and JavaScript.
- Integrated code editor and test-case execution.
- 60-minute assessment timer.
- Automatic submission when time expires.
- Fullscreen monitoring and browser activity tracking.
- Detection and logging of selected suspicious activities.

### 🧑‍💼 Reviewer Dashboard

- View submitted candidate assessments.
- Inspect candidate submissions and scores.
- Review question-wise evaluation results.
- Examine integrity flags and audit events.
- Verify the integrity of the audit hash chain.

### 🔐 Assessment Integrity

- Session-based authentication.
- Browser focus and fullscreen event monitoring.
- Paste and other selected interaction event logging.
- Tamper-evident hash-chain verification.
- Server-side assessment evaluation.

### ⚙️ Automated Code Evaluation

- Judge0 integration for executing code.
- Multiple programming language support.
- Automated test-case comparison.
- Question-wise and total score calculation.

## 🧰 Technology Stack

| Technology         | Purpose                           |
| ------------------ | --------------------------------- |
| Next.js 14         | Full-stack application framework  |
| React 18           | User interface                    |
| TypeScript         | Type-safe application development |
| Next.js API Routes | Backend endpoints                 |
| Judge0             | Online code execution             |
| Vitest             | Unit and API testing              |
| Playwright         | End-to-end testing                |
| Git & GitHub       | Version control                   |

## 🏗️ Architecture

```text
              ┌─────────────────────┐
              │      ProctorLens    │
              │    Next.js App      │
              └──────────┬──────────┘
                         │
             ┌───────────┴───────────┐
             │                       │
      ┌──────▼──────┐         ┌──────▼──────┐
      │  Candidate  │         │  Reviewer   │
      │  Workspace │         │  Dashboard  │
      └──────┬──────┘         └──────┬──────┘
             │                       │
             └───────────┬───────────┘
                         │
                ┌────────▼────────┐
                │  Backend APIs   │
                └────────┬────────┘
                         │
          ┌──────────────┼──────────────┐
          │              │              │
    ┌─────▼─────┐  ┌─────▼─────┐  ┌─────▼──────┐
    │  Judge0   │  │ Assessment│  │ Audit Log  │
    │ Execution │  │ Evaluation│  │ Hash Chain │
    └───────────┘  └───────────┘  └────────────┘
```

## 🔄 Application Workflow

1. Candidate opens the application.
2. Candidate starts a secure assessment.
3. A session is created and the assessment timer begins.
4. Candidate solves coding questions in the workspace.
5. Code is executed and evaluated using Judge0.
6. Assessment activity is monitored and logged.
7. Candidate submits the assessment.
8. Reviewer opens the dashboard to inspect the results and audit information.

## 🚀 Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm
- Git
- Internet connection for Judge0 code execution

### 1. Clone the repository

```bash
git clone https://github.com/Praveen4584/ProctorLens.git
cd ProctorLens
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
JUDGE0_API_URL=https://ce.judge0.com
```

If your Judge0 provider supplies an authentication token, configure it privately:

```env
JUDGE0_AUTH_TOKEN=your_token_here
```

Never commit `.env.local` or expose API tokens publicly.

### 4. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3004
```

### 5. Application Routes

| Route            | Description                  |
| ---------------- | ---------------------------- |
| `/`              | Candidate landing page       |
| `/workspace`     | Coding assessment workspace  |
| `/reviewer`      | Reviewer dashboard           |
| `/reviewer/[id]` | Individual assessment report |

## 🧪 Testing

Run the following commands from the project root.

### Run all tests

```bash
npm test
```

### Unit tests

```bash
npm run test:unit
```

### API tests

```bash
npm run test:api
```

### End-to-end tests

```bash
npm run test:e2e
```

### Production build

```bash
npm run build
```

These commands are provided by the project's package configuration. Actual test results depend on the configured test files and environment.

## 💡 Framework and Technology Rationale

**Why Next.js?**

Next.js provides frontend and backend capabilities within one framework. Its App Router and API routes help organize the candidate interface, reviewer dashboard, and assessment services without requiring a separate backend application.

**Why TypeScript?**

TypeScript improves maintainability through static type checking and helps reduce errors when handling assessment sessions, programming languages, and evaluation results.

**Why Judge0?**

Judge0 provides an execution environment for multiple programming languages, allowing submitted code to be evaluated against predefined test cases without implementing separate execution engines for each language.

**Why Vitest and Playwright?**

Vitest supports unit and API testing, while Playwright supports browser-based end-to-end testing.

## 🤖 AI Usage Disclosure

AI tools were used as development assistants during this project for activities such as:

- Exploring implementation approaches and application architecture.
- Assistance with code generation and debugging.
- Improving documentation and technical explanations.
- Reviewing implementation ideas and resolving development issues.

AI-generated suggestions were reviewed and integrated into the project as part of the development process. AI tools were used as assistants, not as a replacement for understanding, testing, or validating the application.

## ⚠️ Current Limitations

- Browser monitoring records selected activity signals; it is not an unbreakable operating-system-level lockdown.
- Code execution depends on the availability and limits of the configured Judge0 provider.
- The current session repository uses in-memory storage, so session data can be lost when the server restarts.
- Production deployment should use persistent database storage and appropriate authentication and access controls.

## 🔮 Future Enhancements

- Persistent database integration.
- Role-based authentication for candidates and reviewers.
- Advanced proctoring and reporting.
- More programming challenges and configurable test cases.
- Deployment-ready monitoring and analytics.
- Improved reviewer filtering and assessment management.

## 👨‍💻 Author

**Praveen Rathod**

GitHub: [https://github.com/Praveen4584](https://github.com/Praveen4584)

---

\<p align="center">
&#x20; Built to make online coding assessments more transparent, reliable, and verifiable.
\</p>
