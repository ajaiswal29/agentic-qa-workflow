# Agentic QA Workflow — System Architecture

## 1. Overview

The Agentic QA Workflow is a lightweight automation and AI-assisted failure triage system designed to improve regression analysis, reduce manual investigation effort, and provide evidence-based QA release insights.

The workflow integrates automated test execution, structured failure evidence, AI-powered triage, report generation, run history, and a dashboard.

## 2. Architecture Flow

```text
        ┌────────────────────────────┐
        │   Playwright Test Suite   │
        │    API + UI Testing       │
        └─────────────┬─────────────┘
                      │
                      ▼
        ┌────────────────────────────┐
        │   Test Execution Results   │
        │ JSON + Screenshots + Logs  │
        └─────────────┬─────────────┘
                      │
                      ▼
        ┌────────────────────────────┐
        │   Failure Evidence Layer   │
        │ Error + Context + Evidence │
        └─────────────┬─────────────┘
                      │
                      ▼
        ┌────────────────────────────┐
        │   AI Triage Engine          │
        │ Gemini + Rule-based Fallback│
        └─────────────┬─────────────┘
                      │
                      ▼
        ┌────────────────────────────┐
        │ Structured Triage Reports   │
        │ JSON + Markdown             │
        └─────────────┬─────────────┘
                      │
           ┌──────────┴──────────┐
           ▼                     ▼
 ┌───────────────────┐  ┌─────────────────────┐
 │ Run History Archive│  │ QA Dashboard         │
 │ JSON Snapshots    │  │ Metrics + Triage     │
 └───────────────────┘  └─────────────────────┘
```

## 3. Components

### Test Execution Layer
- Playwright with TypeScript.
- API and UI automated test suites.
- Produces execution results and failure artifacts.

### Evidence Layer
- Captures test errors, assertion details, and relevant execution context.
- Uses structured execution results as input for failure analysis.

### Triage Engine
- Uses Google Gemini for AI-assisted failure classification.
- Classifies failures into categories such as TEST_ISSUE and PRODUCT_BUG.
- Generates recommendations, severity, confidence, and review guidance.
- Uses a rule-based fallback when AI analysis is unavailable.

### Reporting Layer
- Generates machine-readable JSON reports.
- Generates Markdown reports for review and debugging.

### Run History
- Archives each triage run.
- Maintains historical execution metrics.
- Enables comparison between recent executions.

### Dashboard
- Displays execution metrics.
- Shows failure classification and evidence.
- Provides release readiness advisory.
- Compares recent runs to support trend analysis.

## 4. Workflow

1. Execute automated API and UI tests.
2. Collect execution results and failure evidence.
3. Analyze failures using the configured triage provider.
4. Apply fallback logic if AI analysis is unavailable.
5. Generate structured JSON and Markdown reports.
6. Archive the run and update history.
7. Visualize results and comparisons in the dashboard.

## 5. Design Principles

- Evidence-driven failure analysis.
- AI-assisted, not AI-controlled, decision-making.
- Provider failure resilience through fallback.
- Traceability through archived execution results.
- Human oversight for release decisions.
- Extensible architecture for additional integrations.

## 6. Limitations

- AI classifications are probabilistic and may be incorrect.
- Failure classification depends on the quality of test evidence.
- AI availability and latency may affect analysis.
- Release readiness is advisory and does not replace QA approval.
- Historical comparisons currently depend on archived execution metrics.
