# ProctorLens — Visual Application Walkthrough

This guide demonstrates the candidate assessment experience and reviewer workflow using screenshots captured from the running application.

## 1. Candidate registration / landing page

The candidate begins at the ProctorLens registration screen and provides the required details before entering an assessment.

![ProctorLens candidate registration page](screenshots/01-landing-page.png)

## 2. Coding assessment workspace

After starting the assessment, the candidate enters the coding workspace. The interface presents five programming questions, a language selector, a code editor, the assessment timer, integrity monitoring information, and controls to run tests or submit the assessment.

Supported languages shown by the application include Python, Java, C, C++, and JavaScript.

![ProctorLens coding workspace](screenshots/02-coding-workspace.png)

## 3. Individual candidate report

After submission, a reviewer can open an individual assessment report to inspect candidate information, assessment status, score, timestamps, and submitted source code.

Personal identifying information has been redacted in this screenshot before publication.

![Individual candidate assessment report](screenshots/03-candidate-report.png)

## 4. Reviewer dashboard

The reviewer dashboard provides an overview of candidate assessments, including submission status, scores, integrity flags, and an action to open each candidate's detailed report.

Personal identifying information has been redacted in this screenshot before publication.

![ProctorLens reviewer dashboard](screenshots/04-reviewer-dashboard.png)

## 5. End-to-end flow

1. Candidate opens ProctorLens and completes registration.
2. Candidate starts a secure assessment session.
3. Candidate solves the coding questions in the workspace.
4. Candidate runs code against the configured test cases.
5. The application records selected browser activity events during the assessment.
6. Candidate submits the assessment; the backend evaluates the submitted answers.
7. Reviewer opens the dashboard and inspects the candidate report and available audit information.

## 6. Implementation notes

- Browser monitoring records selected activity signals; it is not an operating-system-level lockdown.
- Code execution depends on the configured Judge0 service.
- The current session repository uses in-memory storage, so session records may be lost when the server restarts.
- Screenshots are illustrative evidence of the application interface and do not replace testing the application.

