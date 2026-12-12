# ProctorLens – Tamper-Evident Proctored Assessment Platform

ProctorLens is a web-based proctored assessment application designed to conduct programming assessments while monitoring candidate activity and maintaining a tamper-evident audit trail.

The platform provides a candidate workspace for solving programming questions and a reviewer dashboard for examining submissions, integrity flags, and audit events.

## Key Features

### Candidate Module
- Candidate registration and assessment session creation.
- Programming workspace with a code editor.
- JavaScript code execution.
- Assessment timer.
- Monitoring of browser focus and tab-switch activity.
- Detection of paste activity.
- Full-screen exit monitoring.
- Automatic event synchronization.
- Code submission.

### Reviewer Module
- Reviewer dashboard displaying assessment sessions.
- Candidate submission details.
- Submitted code visibility.
- Integrity flags and suspicious activity indicators.
- Audit event history.
- Hash-chain integrity verification.
- Automatic source-code-based scoring.

### Integrity and Audit
- Event validation on the server.
- Detection of duplicate blur and unexpected focus events.
- Client timestamp and clock-skew checks.
- Snapshot frequency validation.
- SHA-256 hash-linked audit events.
- Verification of audit-chain integrity.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 14 | Web application framework |
| React 18 | User interface |
| TypeScript | Type-safe development |
| Node.js | Server-side runtime |
| CSS | Application styling |
| Vitest | Unit and API testing |
| Playwright | End-to-end testing |
| Git and GitHub | Version control and source hosting |

## Project Structure

```text
ProctorLens/
│
├── docs/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── reviewer/
│   │   │   └── sessions/
│   │   ├── onboarding/
│   │   ├── reviewer/
│   │   ├── workspace/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   └── lib/
│       ├── domain/
│       └── service/
│
├── tests/
├── package.json
├── package-lock.json
├── tsconfig.json
└── vitest.config.ts
```

## Installation and Setup

### Prerequisites

- Node.js (18 or later recommended)
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Praveen4584/ProctorLens.git
```

### 2. Navigate to the Project

```bash
cd ProctorLens
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Open the Application

Visit:

```text
http://localhost:3000
```

## Application Workflow

### Candidate Workflow

1. Open the ProctorLens application.
2. Complete candidate onboarding.
3. Start an assessment session.
4. Enter the programming workspace.
5. Select a programming language and write code.
6. Work on the programming challenge.
7. Submit the solution.

### Reviewer Workflow

1. Open the reviewer dashboard at `/reviewer`.
2. View available candidate sessions.
3. Select a candidate using View Details.
4. Examine submitted code and assessment information.
5. Review integrity flags and audit events.
6. Verify the audit hash chain.

## Testing

The project includes Vitest and Playwright test tooling.

Run the available test commands:

### Run All Vitest Tests

```bash
npm test
```

### Run Unit Tests

```bash
npm run test:unit
```

### Run API Tests

```bash
npm run test:api
```

### Run End-to-End Tests

```bash
npm run test:e2e
```

### Production Build

```bash
npm run build
```

## Framework Selection Rationale

Next.js was selected because it supports both frontend development and server-side API routes within a single application.

React provides reusable UI components, while TypeScript improves code maintainability and helps identify type-related errors during development.

Vitest and Playwright provide testing tools for validating application logic and user workflows.

## Current Implementation Notes

- Assessment session data currently uses an in-memory implementation and may reset when the server restarts.
- Automatic scoring uses source-code pattern checks rather than comprehensive hidden test-case execution.
- The application is a prototype and should not be treated as a production-grade examination security system.

## AI Usage Disclosure

AI tools were used as development assistance for understanding implementation concepts, debugging, improving code, and preparing project documentation.

The generated suggestions were reviewed and adapted during development and testing.

## Future Enhancements

- Persistent database integration.
- Support for additional programming languages.
- More comprehensive automated code evaluation.
- Enhanced reviewer analytics.
- Stronger session security and monitoring.
- Improved offline event synchronization.

## Author

**Praveen Rathod**

GitHub: https://github.com/Praveen4584

## Repository

https://github.com/Praveen4584/ProctorLens