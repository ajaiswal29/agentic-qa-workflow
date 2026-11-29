# Agentic QA Workflow (Phase 1 Foundation)

Minimal TypeScript and Playwright Test foundation targeting the hosted OWASP Juice Shop (`https://juice-shop.herokuapp.com/`).

## Prerequisites

- **Node.js** `>= 18.0.0` (LTS 20 or 22 recommended)
- **npm** (bundled with Node.js)

## Project Structure

```text
agentic-qa-workflow/
├── package.json
├── tsconfig.json
├── playwright.config.ts
├── README.md
└── tests/
    ├── api/
    │   └── products.spec.ts
    └── ui/
        └── accessibility.spec.ts
```

## Setup & Installation

Install npm dependencies and Playwright's Chromium browser:

```bash
npm install
npx playwright install chromium
```

## Running Validation & Tests

```bash
# Type-check TypeScript files
npm run typecheck

# Run all Playwright tests (API + UI)
npm test

# Run only the API test
npm run test:api

# Run only the UI test
npm run test:ui

# Open the HTML test report
npm run report
```

## Configuration

The target URL defaults to `https://juice-shop.herokuapp.com/` in `playwright.config.ts`. You can override it at runtime using the `BASE_URL` environment variable:

```powershell
$env:BASE_URL = "https://juice-shop.herokuapp.com/"
npm test
```
