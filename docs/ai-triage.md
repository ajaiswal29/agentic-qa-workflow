# Phase 4: AI Failure Triage Agent

This document describes the Phase 4 failure triage workflow implemented in `src/triage/`.

> **Source of Truth Principle:** Playwright test assertions determine pass/fail outcomes. The triage agent is strictly advisory and never overrides or alters Playwright test results.

---

## 1. Architecture

```text
Playwright Execution (npm test / npm run demo:failure)
  │
  ▼
test-results/playwright-results.json  (+ screenshots, error-context.md)
  │
  ▼
Evidence Collector (src/triage/collector.ts)
  │  Extracts testName, testFile, testType (API/UI), expected/actual values,
  │  ANSI-cleaned errorMessage, stackTrace, duration, retryInfo, attachments,
  │  error-context snippet, and API failure details.
  ▼
Provider Abstraction (src/triage/providers/)
  ├── GeminiTriageProvider           (GEMINI_API_KEY / GOOGLE_API_KEY)
  ├── OpenAICompatibleTriageProvider (OPENAI_API_KEY / OPENAI_BASE_URL)
  └── RuleBasedFallbackClassifier    (explicitly labeled RULE_BASED_FALLBACK)
  │
  ▼
Report Generator (src/triage/agent.ts + src/triage/reporter.ts)
  ├── reports/triage-report.json
  └── reports/triage-report.md
```

---

## 2. AI Provider Setup

Credentials are read exclusively from environment variables (never hardcoded):

### Option A: Google Gemini API (Recommended Free Tier)
1. Create an API key in Google AI Studio.
2. Set the key in your terminal before running triage:
   - **PowerShell:**
     ```powershell
     $env:GEMINI_API_KEY = "your-gemini-api-key"
     ```
   - **Bash:**
     ```bash
     export GEMINI_API_KEY="your-gemini-api-key"
     ```
   - Optional model override: `$env:GEMINI_MODEL = "gemini-2.5-flash"` (default: `gemini-2.5-flash`).

### Option B: OpenAI-Compatible Provider (OpenAI, Groq, OpenRouter, Local Gateway)
- **PowerShell:**
  ```powershell
  $env:OPENAI_API_KEY = "your-api-key"
  # Optional overrides:
  # $env:OPENAI_BASE_URL = "https://api.openai.com/v1"
  # $env:OPENAI_MODEL = "gpt-4o-mini"
  ```

### Option C: Rule-Based Fallback (No API Key Configured)
- If neither `GEMINI_API_KEY`/`GOOGLE_API_KEY` nor `OPENAI_API_KEY` is set (or if `AI_PROVIDER=fallback`), the workflow prints setup instructions and uses `RuleBasedFallbackClassifier`.
- Every fallback classification is stamped with `analysisSource: "RULE_BASED_FALLBACK"`, `provider: "rule-based-fallback"`, `model: "none"`, and `humanReviewRequired: true`.

---

## 3. How to Execute Triage

### Run Triage Against Latest Playwright Execution
```bash
# Run the standard passing API + UI suite (generates test-results/playwright-results.json)
npm test

# Run triage against the latest results
npm run triage
```

### Run Isolated Demo Failure + Automatic Triage
```bash
npm run demo:failure
```
This runs only `tests/demo/triage-demo.spec.ts` (isolated via `INCLUDE_DEMO_FAILURE=1`, so normal `npm test`, `npm run test:api`, and `npm run test:ui` remain unaffected), captures genuine Playwright failure evidence, and invokes the triage agent to generate:
- `reports/triage-report.json`
- `reports/triage-report.md`

---

## 4. Example Classifications

| Category | When Used | Example Evidence |
| :--- | :--- | :--- |
| `PRODUCT_BUG` | Application behavior, status code, or rendered value diverges from verified specification. | `GET /api/Products` returns `500` or product card displays `1.99¤` when `0.99¤` was expected. |
| `TEST_ISSUE` | Stale selector, strict-mode locator conflict, invalid test assumption, or bad test setup. | `strict mode violation: locator('mat-toolbar') resolved to 2 elements` or wrong `aria-label` in test code. |
| `ENVIRONMENT_ISSUE` | Target host unreachable, DNS/network failure, Heroku `503`, or transient timeout during app cold start. | `HTTP/1.1 503 Service Unavailable` or `net::ERR_CONNECTION_REFUSED`. |
| `INCONCLUSIVE` | Insufficient evidence or ambiguous failure without clear product vs. test attribution. | Process aborted mid-run or generic timeout with no error context. |

---

## 5. Limitations

- **Text-first AI inspection:** The current AI prompt includes structured error messages, stack traces, API messages, attachment metadata, and Playwright's `error-context.md` snapshot, rather than uploading raw PNG screenshots or Playwright trace zip archives. Attachments not sent to the model are explicitly flagged `inspectedByAi: false` so the AI does not pretend to have viewed screenshots.
- **Single-run scope (Phase 4):** Cross-run trend comparisons, reporting agent summaries, HTML dashboards, and release verdicts are deferred to later phases.
- **Fallback heuristics:** `RULE_BASED_FALLBACK` relies on simple keyword matching and cannot reason semantically about business expectations.

---

## 6. Privacy Considerations

- Only failed test metadata (test names, file paths, assertion messages, stack traces, and truncated `error-context.md` text) is transmitted to an external AI provider when `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured.
- No API keys are stored in the repository; Gemini keys are sent via the `x-goog-api-key` HTTP header rather than query parameters.
- Avoid putting real PII, production tokens, or sensitive credentials into test assertion strings or console logs, since Playwright failure messages and `stdout`/`stderr` are included in collected failure evidence.

---

## 7. Human Review Workflow

1. **Automated Execution:** Playwright executes tests and writes `test-results/playwright-results.json`.
2. **Evidence Collection & Triage:** `npm run triage` extracts evidence and generates `reports/triage-report.json` and `reports/triage-report.md`.
3. **QA Lead Triage Gate:** The QA Lead inspects every entry with `humanReviewRequired: true` (and any `RULE_BASED_FALLBACK` or low-confidence result), verifies the cited `evidence` against the raw screenshot/trace in `test-results/`, confirms whether the `rootCauseHypothesis` is accurate, and decides whether to file a product defect, fix a test script, or rerun after an environment check.
