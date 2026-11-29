import type {
  CollectedFailureEvidence,
  FailureCategory,
  SeverityLevel,
  TriageClassification,
} from '../types.ts';

const VALID_CATEGORIES = new Set<FailureCategory>([
  'PRODUCT_BUG',
  'TEST_ISSUE',
  'ENVIRONMENT_ISSUE',
  'INCONCLUSIVE',
]);

const VALID_SEVERITIES = new Set<SeverityLevel>([
  'Critical',
  'High',
  'Medium',
  'Low',
]);

/**
 * Builds a strict, evidence-grounded prompt for LLM failure triage.
 */
export function buildTriagePrompt(evidence: CollectedFailureEvidence): string {
  const payload = {
    testName: evidence.testName,
    testFile: evidence.testFile,
    testType: evidence.testType,
    projectName: evidence.projectName,
    expectedStatus: evidence.expectedStatus,
    actualStatus: evidence.actualStatus,
    expectedResult: evidence.expectedResult,
    actualResult: evidence.actualResult,
    errorMessage: evidence.errorMessage,
    errorLocation: evidence.errorLocation,
    stackTrace: evidence.stackTrace ? evidence.stackTrace.slice(0, 1500) : null,
    durationMs: evidence.durationMs,
    retryInfo: evidence.retryInfo,
    attachments: evidence.attachments.map((att) => ({
      name: att.name,
      contentType: att.contentType,
      path: att.path,
      inspectedByAi: att.name === 'error-context' && evidence.errorContextSnippet !== null,
    })),
    errorContextSnippet: evidence.errorContextSnippet,
    apiDetails: evidence.apiDetails,
  };

  return [
    'You are a Principal QA Lead performing failure triage on an automated Playwright test failure.',
    '',
    'STRICT GROUNDING RULES:',
    '1. Analyze ONLY the JSON evidence provided below.',
    '2. Do NOT fabricate logs, HTTP headers, or DOM elements.',
    '3. Notice attachments where "inspectedByAi" is false (e.g. PNG screenshots). Do NOT claim to have viewed screenshot images.',
    '4. Clearly separate observed facts ("evidence") from inference ("rootCauseHypothesis").',
    '5. Choose exactly one failureCategory from: PRODUCT_BUG, TEST_ISSUE, ENVIRONMENT_ISSUE, INCONCLUSIVE.',
    '6. Choose exactly one severity from: Critical, High, Medium, Low.',
    '7. Return ONLY valid JSON matching this exact schema:',
    '{',
    '  "testName": string,',
    '  "failureCategory": "PRODUCT_BUG" | "TEST_ISSUE" | "ENVIRONMENT_ISSUE" | "INCONCLUSIVE",',
    '  "severity": "Critical" | "High" | "Medium" | "Low",',
    '  "confidenceScore": number (integer 0-100),',
    '  "evidence": string[] (2-5 verbatim or directly observed facts from the evidence),',
    '  "rootCauseHypothesis": string,',
    '  "recommendedNextAction": string,',
    '  "humanReviewRequired": boolean,',
    '  "explanation": string (concise 1-3 sentence explanation for a QA Lead)',
    '}',
    '',
    'FAILURE EVIDENCE:',
    JSON.stringify(payload, null, 2),
  ].join('\n');
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

/**
 * Parses and validates structured JSON returned by an AI provider.
 */
export function parseAndValidateAiJson(
  rawText: string,
  fallbackTestName: string
): TriageClassification {
  const parsed = JSON.parse(stripJsonCodeFences(rawText)) as Record<string, unknown>;

  const category = parsed.failureCategory;
  if (typeof category !== 'string' || !VALID_CATEGORIES.has(category as FailureCategory)) {
    throw new Error(`AI response contained invalid failureCategory: ${String(category)}`);
  }

  const severity = parsed.severity;
  if (typeof severity !== 'string' || !VALID_SEVERITIES.has(severity as SeverityLevel)) {
    throw new Error(`AI response contained invalid severity: ${String(severity)}`);
  }

  const rawConfidence = Number(parsed.confidenceScore);
  const confidenceScore = Number.isFinite(rawConfidence)
    ? Math.max(0, Math.min(100, Math.round(rawConfidence)))
    : 50;

  const evidenceList = Array.isArray(parsed.evidence)
    ? parsed.evidence.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  if (evidenceList.length === 0) {
    throw new Error('AI response did not include any observed evidence items.');
  }

  const rootCauseHypothesis =
    typeof parsed.rootCauseHypothesis === 'string' && parsed.rootCauseHypothesis.trim()
      ? parsed.rootCauseHypothesis.trim()
      : 'No root cause hypothesis provided.';

  const recommendedNextAction =
    typeof parsed.recommendedNextAction === 'string' && parsed.recommendedNextAction.trim()
      ? parsed.recommendedNextAction.trim()
      : 'Review test evidence manually.';

  const explanation =
    typeof parsed.explanation === 'string' && parsed.explanation.trim()
      ? parsed.explanation.trim()
      : rootCauseHypothesis;

  return {
    testName:
      typeof parsed.testName === 'string' && parsed.testName.trim()
        ? parsed.testName.trim()
        : fallbackTestName,
    failureCategory: category as FailureCategory,
    severity: severity as SeverityLevel,
    confidenceScore,
    evidence: evidenceList,
    rootCauseHypothesis,
    recommendedNextAction,
    humanReviewRequired:
      typeof parsed.humanReviewRequired === 'boolean' ? parsed.humanReviewRequired : true,
    explanation,
  };
}
