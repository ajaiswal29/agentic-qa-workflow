import type {
  AIProviderInfo,
  CollectedFailureEvidence,
  FailureCategory,
  SeverityLevel,
  TriageClassification,
} from '../types.ts';
import type { TriageProvider } from './types.ts';

/**
 * Deterministic rule-based fallback classifier used ONLY when no AI provider
 * is configured or an AI API request fails. Always labeled RULE_BASED_FALLBACK.
 */
export class RuleBasedFallbackClassifier implements TriageProvider {
  readonly info: AIProviderInfo = {
    analysisSource: 'RULE_BASED_FALLBACK',
    provider: 'rule-based-fallback',
    model: 'none',
  };

  isConfigured(): boolean {
    return true;
  }

  async analyzeFailure(evidence: CollectedFailureEvidence): Promise<TriageClassification> {
    const msg = evidence.errorMessage;
    const lower = msg.toLowerCase();

    let failureCategory: FailureCategory = 'INCONCLUSIVE';
    let severity: SeverityLevel = 'Medium';
    let confidenceScore = 50;
    let hypothesis =
      'Rule-based fallback could not conclusively isolate product vs test root cause.';
    let action =
      'Review the error message, stack trace, and attachments manually, or re-run with an AI provider configured.';

    if (
      /econnrefused|enotfound|etimedout|503 service unavailable|502 bad gateway|net::err_|socket hang up/i.test(
        lower
      )
    ) {
      failureCategory = 'ENVIRONMENT_ISSUE';
      severity = 'High';
      confidenceScore = 75;
      hypothesis =
        'Network or upstream service unavailability pattern detected in the failure message.';
      action =
        'Verify target application reachability (https://juice-shop.herokuapp.com/) and re-run the suite.';
    } else if (
      /strict mode violation|waiting for locator|waiting for getby|test timeout of .* exceeded/i.test(
        lower
      ) &&
      !/expected substring|expected: .*received:/i.test(lower)
    ) {
      failureCategory = 'TEST_ISSUE';
      severity = 'Medium';
      confidenceScore = 65;
      hypothesis =
        'Locator resolution or timeout pattern suggests a selector mismatch, timing issue, or UI change.';
      action =
        'Inspect the error-context DOM snapshot or screenshot and verify the Playwright locator.';
    } else if (
      evidence.expectedResult !== null ||
      evidence.actualResult !== null ||
      /expected substring:|received string:|tohavecount|tobe\(/i.test(lower)
    ) {
      failureCategory = 'PRODUCT_BUG';
      severity = evidence.testType === 'API' ? 'High' : 'Medium';
      confidenceScore = 60;
      hypothesis =
        'Assertion mismatch between expected value and actual application output (could be a product defect or outdated test expectation).';
      action =
        'Compare expected vs received values against product requirements; confirm whether the test expectation or application behavior is wrong.';
    }

    const observedEvidence: string[] = [
      `Test "${evidence.testName}" (${evidence.testType}) failed in ${evidence.testFile} after ${evidence.durationMs}ms.`,
      `Observed error: ${msg.split('\n').slice(0, 3).join(' | ')}`,
    ];

    if (evidence.expectedResult) {
      observedEvidence.push(`Expected output recorded: ${evidence.expectedResult}`);
    }
    if (evidence.actualResult) {
      observedEvidence.push(`Actual output recorded: ${evidence.actualResult}`);
    }
    if (evidence.attachments.length > 0) {
      observedEvidence.push(
        `Attachments present on disk (not inspected by fallback): ${evidence.attachments
          .map((a) => `${a.name}${a.path ? ` (${a.path})` : ''}`)
          .join(', ')}`
      );
    }

    return {
      testName: evidence.testName,
      failureCategory,
      severity,
      confidenceScore,
      evidence: observedEvidence,
      rootCauseHypothesis: `[RULE_BASED_FALLBACK] ${hypothesis}`,
      recommendedNextAction: action,
      humanReviewRequired: true,
      explanation: `[RULE_BASED_FALLBACK - Not AI analysis] Classified via deterministic keyword matching as ${failureCategory}. Human review is required.`,
    };
  }
}
