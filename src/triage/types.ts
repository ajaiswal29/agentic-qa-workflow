export type FailureCategory =
  | 'PRODUCT_BUG'
  | 'TEST_ISSUE'
  | 'ENVIRONMENT_ISSUE'
  | 'INCONCLUSIVE';

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type AnalysisSource = 'AI_PROVIDER' | 'RULE_BASED_FALLBACK';

export interface FailureAttachment {
  name: string;
  contentType: string;
  path: string | null;
}

export interface RetryInfo {
  attempt: number;
  totalAttempts: number;
  wasRetried: boolean;
}

export interface ApiFailureDetails {
  extractedMessages: string[];
}

export interface CollectedFailureEvidence {
  testName: string;
  testFile: string;
  testType: 'API' | 'UI' | 'UNKNOWN';
  projectName: string;
  expectedStatus: string;
  actualStatus: string;
  expectedResult: string | null;
  actualResult: string | null;
  errorMessage: string;
  stackTrace: string | null;
  errorLocation: string | null;
  durationMs: number;
  retryInfo: RetryInfo;
  attachments: FailureAttachment[];
  errorContextSnippet: string | null;
  apiDetails: ApiFailureDetails | null;
}

export interface PlaywrightRunSummary {
  startTime: string;
  durationMs: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  total: number;
}

export interface CollectedRunEvidence {
  sourceResultsFile: string;
  runSummary: PlaywrightRunSummary;
  failures: CollectedFailureEvidence[];
}

export interface AIProviderInfo {
  analysisSource: AnalysisSource;
  provider: string;
  model: string;
}

export interface TriageClassification {
  testName: string;
  failureCategory: FailureCategory;
  severity: SeverityLevel;
  confidenceScore: number;
  evidence: string[];
  rootCauseHypothesis: string;
  recommendedNextAction: string;
  humanReviewRequired: boolean;
  explanation: string;
}

export interface TriageItemResult extends TriageClassification {
  testFile: string;
  testType: 'API' | 'UI' | 'UNKNOWN';
  durationMs: number;
  analysisSource: AnalysisSource;
  provider: string;
  model: string;
  fallbackReason?: string;
}

export interface TriageReport {
  generatedAt: string;
  advisoryNotice: string;
  sourceResultsFile: string;
  configuredProvider: AIProviderInfo;
  runSummary: PlaywrightRunSummary;
  totalFailuresAnalyzed: number;
  results: TriageItemResult[];
}
