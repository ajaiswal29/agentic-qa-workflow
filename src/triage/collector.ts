import fs from 'node:fs';
import path from 'node:path';
import type {
  JSONReport,
  JSONReportSTDIOEntry,
  JSONReportSuite,
  JSONReportTest,
  JSONReportTestResult,
} from '@playwright/test/reporter';
import type {
  ApiFailureDetails,
  CollectedFailureEvidence,
  CollectedRunEvidence,
  FailureAttachment,
} from './types.ts';

const ANSI_ESCAPE_REGEX = /\u001b\[[0-9;]*m/g;
const MAX_ERROR_CONTEXT_CHARS = 2500;

function stripAnsi(value: string): string {
  return value.replace(ANSI_ESCAPE_REGEX, '');
}

function normalizeRelativePath(filePath: string): string {
  const relative = path.isAbsolute(filePath)
    ? path.relative(process.cwd(), filePath)
    : filePath;
  return relative.replace(/\\/g, '/');
}

function inferTestType(projectName: string, testFile: string): 'API' | 'UI' | 'UNKNOWN' {
  const normalizedProject = projectName.toLowerCase();
  const normalizedFile = testFile.toLowerCase();

  if (normalizedProject === 'api' || normalizedFile.includes('/api/')) {
    return 'API';
  }
  if (
    normalizedProject === 'ui' ||
    normalizedProject === 'demo' ||
    normalizedFile.includes('/ui/') ||
    normalizedFile.includes('/demo/')
  ) {
    return 'UI';
  }
  return 'UNKNOWN';
}

function extractLineMatch(text: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return null;
}

function extractExpectedAndActual(cleanMessage: string): {
  expectedResult: string | null;
  actualResult: string | null;
} {
  const expectedResult = extractLineMatch(cleanMessage, [
    /^Expected(?:\s+substring|\s+pattern|\s+value)?:\s*(.+)$/m,
  ]);
  const actualResult = extractLineMatch(cleanMessage, [
    /^Received(?:\s+string|\s+value)?:\s*(.+)$/m,
  ]);
  return { expectedResult, actualResult };
}

function readErrorContextSnippet(attachments: FailureAttachment[]): string | null {
  const contextAttachment = attachments.find(
    (att) => att.name === 'error-context' && att.path !== null
  );
  if (!contextAttachment?.path) {
    return null;
  }

  const absolutePath = path.resolve(process.cwd(), contextAttachment.path);
  if (!fs.existsSync(absolutePath)) {
    return null;
  }

  const raw = fs.readFileSync(absolutePath, 'utf8');
  return raw.length > MAX_ERROR_CONTEXT_CHARS
    ? `${raw.slice(0, MAX_ERROR_CONTEXT_CHARS)}\n... [truncated]`
    : raw;
}

function extractStdioText(entries: JSONReportSTDIOEntry[]): string[] {
  const lines: string[] = [];
  for (const entry of entries) {
    if ('text' in entry && entry.text.trim()) {
      lines.push(stripAnsi(entry.text).trim());
    }
  }
  return lines;
}

function extractApiDetails(
  testType: 'API' | 'UI' | 'UNKNOWN',
  cleanMessage: string,
  result: JSONReportTestResult
): ApiFailureDetails | null {
  const messages: string[] = [];
  if (testType === 'API') {
    for (const line of cleanMessage.split('\n')) {
      if (/status|http|\/api\/|\/rest\/|expected|received/i.test(line)) {
        messages.push(line.trim());
      }
    }
  }

  messages.push(...extractStdioText(result.stdout), ...extractStdioText(result.stderr));

  if (messages.length === 0) {
    return null;
  }

  return {
    extractedMessages: messages.slice(0, 12),
  };
}

function pickFailedResult(testCase: JSONReportTest): JSONReportTestResult | null {
  const failedResults = testCase.results.filter(
    (result) =>
      result.status === 'failed' ||
      result.status === 'timedOut' ||
      result.status === 'interrupted'
  );
  if (failedResults.length > 0) {
    return failedResults[failedResults.length - 1];
  }
  return testCase.results.length > 0
    ? testCase.results[testCase.results.length - 1]
    : null;
}

function collectSuiteFailures(
  suite: JSONReportSuite,
  parentTitles: string[],
  failures: CollectedFailureEvidence[]
): void {
  const currentTitles = suite.title ? [...parentTitles, suite.title] : parentTitles;

  for (const spec of suite.specs ?? []) {
    for (const testCase of spec.tests ?? []) {
      if (testCase.status !== 'unexpected' && testCase.status !== 'flaky') {
        continue;
      }

      const failedResult = pickFailedResult(testCase);
      if (!failedResult) {
        continue;
      }

      const testFile = normalizeRelativePath(spec.file || suite.file || 'unknown');
      const testType = inferTestType(testCase.projectName || '', testFile);
      const testName = [...currentTitles, spec.title].filter(Boolean).join(' > ');

      const rawMessage =
        failedResult.error?.message ||
        failedResult.errors?.[0]?.message ||
        'No error message recorded in Playwright JSON report.';
      const cleanMessage = stripAnsi(rawMessage).trim();

      const rawStack = failedResult.error?.stack ?? null;
      const stackTrace = rawStack ? stripAnsi(rawStack).trim() : null;

      const loc = failedResult.errorLocation ?? failedResult.error?.location;
      const errorLocation = loc
        ? `${normalizeRelativePath(loc.file)}:${loc.line}:${loc.column}`
        : null;

      const attachments: FailureAttachment[] = (failedResult.attachments ?? []).map((att) => ({
        name: att.name,
        contentType: att.contentType,
        path: att.path ? normalizeRelativePath(att.path) : null,
      }));

      const { expectedResult, actualResult } = extractExpectedAndActual(cleanMessage);
      const errorContextSnippet = readErrorContextSnippet(attachments);
      const apiDetails = extractApiDetails(testType, cleanMessage, failedResult);

      failures.push({
        testName,
        testFile,
        testType,
        projectName: testCase.projectName || 'default',
        expectedStatus: testCase.expectedStatus,
        actualStatus: failedResult.status ?? testCase.status,
        expectedResult,
        actualResult,
        errorMessage: cleanMessage,
        stackTrace,
        errorLocation,
        durationMs: failedResult.duration,
        retryInfo: {
          attempt: failedResult.retry,
          totalAttempts: testCase.results.length,
          wasRetried: testCase.results.length > 1,
        },
        attachments,
        errorContextSnippet,
        apiDetails,
      });
    }
  }

  for (const childSuite of suite.suites ?? []) {
    collectSuiteFailures(childSuite, currentTitles, failures);
  }
}

/**
 * Reads a Playwright JSON report file and extracts structured evidence for all failed tests.
 */
export function collectPlaywrightFailures(resultsFilePath: string): CollectedRunEvidence {
  const resolvedPath = path.resolve(process.cwd(), resultsFilePath);
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(
      `Playwright JSON results file not found at "${normalizeRelativePath(resolvedPath)}". Run tests first (e.g. "npm test" or "npm run demo:failure").`
    );
  }

  const rawContent = fs.readFileSync(resolvedPath, 'utf8');
  const report = JSON.parse(rawContent) as JSONReport;

  const failures: CollectedFailureEvidence[] = [];
  for (const suite of report.suites ?? []) {
    collectSuiteFailures(suite, [], failures);
  }

  const stats = report.stats ?? {
    startTime: new Date().toISOString(),
    duration: 0,
    expected: 0,
    unexpected: failures.length,
    flaky: 0,
    skipped: 0,
  };

  const total = stats.expected + stats.unexpected + stats.flaky + stats.skipped;

  return {
    sourceResultsFile: normalizeRelativePath(resolvedPath),
    runSummary: {
      startTime: stats.startTime,
      durationMs: Math.round(stats.duration),
      passed: stats.expected,
      failed: stats.unexpected,
      flaky: stats.flaky,
      skipped: stats.skipped,
      total,
    },
    failures,
  };
}
