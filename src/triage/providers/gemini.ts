import type {
  AIProviderInfo,
  CollectedFailureEvidence,
  TriageClassification,
} from '../types.ts';
import { buildTriagePrompt, parseAndValidateAiJson } from './prompt.ts';
import type { TriageProvider } from './types.ts';

interface GeminiCandidatePart {
  text?: string;
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiCandidatePart[];
    };
  }>;
  error?: {
    message?: string;
  };
}

/**
 * Google Gemini REST API provider using native fetch (no external SDK required).
 * Reads GEMINI_API_KEY or GOOGLE_API_KEY from environment variables.
 */
export class GeminiTriageProvider implements TriageProvider {
  readonly info: AIProviderInfo;
  private readonly apiKey: string;
  private readonly model: string;

  constructor(
    apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
    model = process.env.GEMINI_MODEL || 'gemini-3.8-flash'
  ) {
    this.apiKey = apiKey.trim();
    this.model = model.trim();
    this.info = {
      analysisSource: 'AI_PROVIDER',
      provider: 'google-gemini',
      model: this.model,
    };
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async analyzeFailure(evidence: CollectedFailureEvidence): Promise<TriageClassification> {
    if (!this.isConfigured()) {
      throw new Error(
        'Gemini API key is not configured. Set GEMINI_API_KEY (or GOOGLE_API_KEY).'
      );
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': this.apiKey,
      },
      body: JSON.stringify({
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: buildTriagePrompt(evidence) }],
          },
        ],
      }),
    });

    const data = (await response.json()) as GeminiGenerateContentResponse;
    if (!response.ok) {
      throw new Error(
        `Gemini API request failed (${response.status}): ${data.error?.message || response.statusText}`
      );
    }

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!text) {
      throw new Error('Gemini API returned an empty response payload.');
    }

    return parseAndValidateAiJson(text, evidence.testName);
  }
}
