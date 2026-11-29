import { RuleBasedFallbackClassifier } from './fallback.ts';
import { GeminiTriageProvider } from './gemini.ts';
import { OpenAICompatibleTriageProvider } from './openai-compatible.ts';
import type { TriageProvider } from './types.ts';

export interface ProviderResolution {
  provider: TriageProvider;
  configurationNotice: string | null;
}

const SETUP_GUIDE = [
  'No AI provider credentials detected in environment variables.',
  'To enable real AI triage (free tier available with Google AI Studio):',
  '  PowerShell: $env:GEMINI_API_KEY = "your-api-key"',
  '  Bash:       export GEMINI_API_KEY="your-api-key"',
  'Or configure an OpenAI-compatible provider:',
  '  PowerShell: $env:OPENAI_API_KEY = "your-api-key"',
  'Falling back to RULE_BASED_FALLBACK (deterministic keyword classifier, NOT AI).',
].join('\n');

/**
 * Selects the configured AI provider, or returns the explicit RULE_BASED_FALLBACK classifier.
 */
export function resolveTriageProvider(): ProviderResolution {
  const explicit = (process.env.AI_PROVIDER || '').trim().toLowerCase();

  if (explicit === 'fallback') {
    return {
      provider: new RuleBasedFallbackClassifier(),
      configurationNotice:
        'AI_PROVIDER=fallback was explicitly set. Using RULE_BASED_FALLBACK (not AI analysis).',
    };
  }

  const gemini = new GeminiTriageProvider();
  const openai = new OpenAICompatibleTriageProvider();

  if (explicit === 'gemini') {
    if (gemini.isConfigured()) {
      return { provider: gemini, configurationNotice: null };
    }
    return {
      provider: new RuleBasedFallbackClassifier(),
      configurationNotice: `AI_PROVIDER=gemini was set, but GEMINI_API_KEY / GOOGLE_API_KEY is missing.\n${SETUP_GUIDE}`,
    };
  }

  if (explicit === 'openai') {
    if (openai.isConfigured()) {
      return { provider: openai, configurationNotice: null };
    }
    return {
      provider: new RuleBasedFallbackClassifier(),
      configurationNotice: `AI_PROVIDER=openai was set, but OPENAI_API_KEY is missing.\n${SETUP_GUIDE}`,
    };
  }

  if (gemini.isConfigured()) {
    return { provider: gemini, configurationNotice: null };
  }
  if (openai.isConfigured()) {
    return { provider: openai, configurationNotice: null };
  }

  return {
    provider: new RuleBasedFallbackClassifier(),
    configurationNotice: SETUP_GUIDE,
  };
}
