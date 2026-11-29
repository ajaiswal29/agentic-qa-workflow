import type {
  AIProviderInfo,
  CollectedFailureEvidence,
  TriageClassification,
} from '../types.ts';
import { buildTriagePrompt, parseAndValidateAiJson } from './prompt.ts';
import type { TriageProvider } from './types.ts';

interface OpenAIChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
  };
}

/**
 * OpenAI-compatible Chat Completions provider (works with OpenAI, Groq, OpenRouter, etc.).
 * Reads OPENAI_API_KEY, OPENAI_BASE_URL, and OPENAI_MODEL from environment variables.
 */
export class OpenAICompatibleTriageProvider implements TriageProvider {
  readonly info: AIProviderInfo;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(
    apiKey = process.env.OPENAI_API_KEY || '',
    baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    model = process.env.OPENAI_MODEL || 'gpt-4o-mini'
  ) {
    this.apiKey = apiKey.trim();
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model.trim();
    this.info = {
      analysisSource: 'AI_PROVIDER',
      provider: 'openai-compatible',
      model: this.model,
    };
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async analyzeFailure(evidence: CollectedFailureEvidence): Promise<TriageClassification> {
    if (!this.isConfigured()) {
      throw new Error('OPENAI_API_KEY is not configured.');
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are a Principal QA Lead. Return strictly valid JSON.',
          },
          {
            role: 'user',
            content: buildTriagePrompt(evidence),
          },
        ],
      }),
    });

    const data = (await response.json()) as OpenAIChatCompletionResponse;
    if (!response.ok) {
      throw new Error(
        `OpenAI-compatible API request failed (${response.status}): ${
          data.error?.message || response.statusText
        }`
      );
    }

    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('OpenAI-compatible API returned an empty completion.');
    }

    return parseAndValidateAiJson(text, evidence.testName);
  }
}
