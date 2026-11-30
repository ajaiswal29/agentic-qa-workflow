# Agentic QA Workflow

**AI-Assisted Test Execution, Failure Triage & QA Decision Support**

A lightweight **Agentic QA Workflow** built using **Playwright, TypeScript and Google Gemini**, demonstrating how AI agents can assist QA engineers across test planning, test case design, human review, automated test execution, failure triage and QA reporting.

The workflow uses the **OWASP Juice Shop** application running locally and integrates AI-generated testing artifacts, human approval, existing automated API/UI tests, AI-assisted failure analysis and an interactive dashboard for execution insights and historical comparison.

The project targets the hosted [OWASP Juice Shop](https://juice-shop.herokuapp.com/) application and combines automated API/UI testing, evidence collection, AI-assisted failure analysis, reporting and a dashboard.

---

## Overview

The workflow introduces AI agents into the QA lifecycle to support test planning, test design, review and execution analysis while retaining human oversight.

The workflow:

- Uses an AI QA Planner Agent to generate a testing plan.
- Uses an AI Test Designer Agent to generate positive, negative and boundary test scenarios.
- Introduces a human approval gate before automated execution.
- Executes the existing Playwright API and UI automation suites after approval.
- Collects execution results and failure evidence.
- Analyzes failures using Google Gemini with a rule-based fallback.
- Generates failure classification, severity, confidence and recommendations.
- Produces JSON and Markdown reports.
- Archives test executions for historical comparison.
- Provides a dashboard for consolidated QA insights and release-readiness advisory.

> AI-generated plans, scenarios and triage findings are decision-support artifacts. Human review remains essential.

## Architecture

```text
                 ┌──────────────────────┐
                 │  QA Planner Agent    │
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │   Test Designer Agent│
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │  Human Approval Gate │
                 └──────────┬───────────┘_________________
                            ▼                             |
                 ┌──────────────────────┐                 │
                 │  Approved            │      ┌─────────────────────┐
                 └──────────┬───────────┘      │       Rejected      │ 
                            |                  └─────────────────────┘ 
                 ┌──────────────────────┐                 |
                 │   Playwright Tests   │                 |
                 │     API + UI         │        ──────────────────────┐
                 │                      │       │   Blocked            │
                 |                      │       │______________________|     
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │ AI Failure Triage    │
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │   JSON and Markdown  |
                 |      Reports         │
                 └──────────┬───────────┘
                            │
                            ▼
                 ┌──────────────────────┐
                 │Run History           |
                 |and Dashboard         │
                 └──────────┬───────────┘
       
```

---

## Key Features

### 1. AI Agent-Based Test Planning

The QA Planner Agent analyzes the application testing context and generates a structured QA plan.

The Test Designer Agent generates structured test scenarios covering:

- Positive scenarios
- Negative scenarios
- Boundary scenarios

Generated artifacts are saved under the `artifacts/` directory for review.

### 2. Human Approval Gate

The workflow introduces a human approval checkpoint before test execution.

The reviewer can inspect the generated QA plan and test scenarios. Execution is allowed only after explicit approval. The approval decision, reviewer and timestamp are recorded.

### 3. Agentic Workflow Orchestration

The workflow orchestrator coordinates the QA Planner Agent, Test Designer Agent, approval checkpoint, automated test execution and triage reporting.

The workflow can be initiated using:

```bash
npm run agentic:workflow
```

The orchestrator executes the existing Playwright API and UI suites after approval.

### 4. Automated API & UI Testing

Playwright and TypeScript are used to validate application functionality through automated API and UI test suites.

The current automation suite contains:

- **21 API tests**
- **11 UI end-to-end tests**
- **32 total automated tests**

The full suite is executed by the workflow orchestrator after human approval.

### 5. AI-Powered Failure Triage

The triage engine analyzes test failure information and provides structured insights such as:

- Failure classification
- Severity assessment
- Confidence score
- Failure summary
- Investigation recommendations
- Human-review guidance

The AI analysis is intended to help QA engineers prioritize investigation and reduce the effort required to interpret test failures.

### 6. Rule-Based Fallback

The workflow supports a rule-based fallback mechanism when the configured AI provider is unavailable or cannot be used.

The reports identify the analysis source, helping distinguish AI-generated analysis from fallback-based analysis.

### 7. Evidence Collection

Test execution results and available failure evidence are used as context for triage.

Evidence helps QA engineers review the failure independently instead of relying solely on AI-generated conclusions.

### 8. JSON & Markdown Reporting

The workflow generates machine-readable and human-readable reports:

- `reports/triage-report.json`
- `reports/triage-report.md`

These reports contain execution information and triage findings for review.

### 9. Run History & Comparison

Test runs are archived to maintain execution history.

The dashboard compares the latest archived run with a previous run using metrics such as:

- Total tests
- Passed tests
- Failed tests
- Skipped tests
- Pass rate
- Execution duration

This provides a basic view of changes in test execution health over time.

### 10. QA Dashboard

A lightweight dashboard provides a consolidated view of:

- Test execution KPIs
- Failure analysis
- AI analysis source
- Evidence
- Recommendations
- Release-readiness advisory
- Run history
- Run comparison

The dashboard is designed to support QA review and decision-making.

---

## Workflow Artifacts

The workflow generates structured artifacts at different stages:

| Artifact | Description |
|---|---|
| `artifacts/qa-plan.json` | AI-generated QA testing plan |
| `artifacts/designed-test-cases.json` | AI-generated structured test scenarios |
| `artifacts/human-review.json` | Approval decision and review metadata |
| `reports/triage-report.json` | Machine-readable execution and triage report |
| `reports/triage-report.md` | Human-readable triage report |
| `reports/history/` | Archived test execution history |

These artifacts provide visibility into the workflow and support QA review.

## Tech Stack

| Technology | Purpose |
|---|---|
| TypeScript | Test and workflow implementation |
| Playwright | API and UI automation |
| Node.js | Runtime environment |
| Google Gemini | AI-assisted failure analysis |
| JSON | Structured reports and run history |
| Markdown | Human-readable reports and documentation |
| HTML/CSS/JavaScript | QA dashboard |

---

## Project Structure

```text
agentic-qa-workflow/
│
├── dashboard/
│   └── index.html
│
├── docs/
│   ├── architecture.md
│   ├── ai-evaluation.md
│   ├── ai-triage.md
│   ├── api-test-notes.md
│   └── ui-test-notes.md
│
├── reports/
│   ├── triage-report.json
│   ├── triage-report.md
│   └── history/
│
├── scripts/
│   └── archive-run.js
│
├── src/
│   └── triage/
│       └── ...
│
├── tests/
│   ├── api/
│   └── ui/
│
├── playwright.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- Node.js 20 or later recommended
- npm
- Playwright-supported browser
- Google Gemini API key for AI-powered analysis

---

## Setup & Installation

Clone the repository:

```bash
git clone <repository-url>
cd agentic-qa-workflow
```

Install dependencies:

```bash
npm install
```

Install Playwright Chromium:

```bash
npx playwright install chromium
```

---

## Running Tests

### Type-check

```bash
npm run typecheck
```

### Run the complete test suite

```bash
npm run test
```

### Run API tests

```bash
npm run test:api
```

### Run UI tests

```bash
npm run test:ui
```

### Run the Agentic QA Workflow

```bash
npm run agentic:workflow
```

The agentic workflow generates a QA plan and test scenarios, pauses for human approval and executes the complete API and UI test suite after approval. It then generates triage and reporting artifacts.
```

---

## AI Failure Triage Workflow

### Configure the Gemini API key

Set your API key in PowerShell for the current terminal session:

```powershell
$env:GEMINI_API_KEY="your-api-key"
```

Do not commit or share your API key.

### Execute the controlled failure demo

```bash
npm run demo:failure
```

This command triggers an isolated test failure intended to demonstrate the failure-triage workflow.

### Analyze the failure

```bash
npm run triage
```

The workflow analyzes the available test execution results and generates triage reports.

The triage command also archives the run as part of the workflow.

Generated reports:

```text
reports/triage-report.json
reports/triage-report.md
```

---

## Dashboard

The dashboard displays test execution information, failure analysis, evidence, recommendations and historical comparison.

Start the local dashboard server from the project root:

```bash
npx http-server -p 8080
```

Open the dashboard in your browser:

```text
http://127.0.0.1:8080/dashboard/
```

Keep the server running while viewing the dashboard.

---

## Run History

Triage executions are archived automatically through the triage workflow.

The history is maintained under:

```text
reports/history/
```

The dashboard uses the archived run data to compare recent executions.

---

## AI Analysis & Human Oversight

AI-generated triage is intended to assist QA engineers rather than replace their judgment.

The workflow emphasizes:

- Evidence-based analysis
- Transparent analysis-source reporting
- Fallback support
- Human review
- Advisory recommendations

The AI-generated confidence score is a model-provided heuristic and is not a statistically calibrated probability of correctness.

The current prototype has not been evaluated against a sufficiently large, labeled dataset to establish classification accuracy.

---

## Limitations

- The prototype targets a hosted test application whose availability and behavior may change.
- AI-generated classifications may be inaccurate or incomplete.
- Confidence scores are not statistically calibrated.
- The current implementation has limited historical data.
- No formal precision, recall or F1 benchmark has been established.
- Release-readiness indicators are advisory only.
- AI triage does not replace manual investigation or QA approval.


---

## Future Enhancements

Potential enhancements include:

- Jira integration for failure-to-ticket workflows.
- CI/CD pipeline integration.
- Failure clustering across executions.
- Historical failure-pattern analysis.
- AI triage feedback loop from QA reviewers.
- Confidence calibration.
- Evaluation against a labeled failure dataset.
- Enhanced regression-impact analysis.
- Integration with additional AI providers.

---

## Documentation

Additional documentation is available under `docs/`:

- **Architecture:** `docs/architecture.md`
- **AI Evaluation:** `docs/ai-evaluation.md`
- **AI Triage:** `docs/ai-triage.md`
- **API Testing:** `docs/api-test-notes.md`
- **UI Testing:** `docs/ui-test-notes.md`

---

## Disclaimer

This is a proof-of-concept project developed to demonstrate an AI-assisted QA workflow.

AI-generated findings are intended to support investigation and prioritization. All classifications, recommendations and release decisions must be reviewed and validated by a qualified QA engineer.

---

**Built with Playwright, TypeScript and AI-assisted QA workflows.**