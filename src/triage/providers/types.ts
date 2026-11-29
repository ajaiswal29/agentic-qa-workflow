import type {
  AIProviderInfo,
  CollectedFailureEvidence,
  TriageClassification,
} from '../types.ts';

export interface TriageProvider {
  readonly info: AIProviderInfo;
  isConfigured(): boolean;
  analyzeFailure(evidence: CollectedFailureEvidence): Promise<TriageClassification>;
}
