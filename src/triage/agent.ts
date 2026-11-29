import fs from 'node:fs';
import path from 'node:path';
import { collectPlaywrightFailures } from './collector.ts';
import { resolveTriageProvider } from './providers/factory.ts';
import { RuleBasedFallbackClassifier } from './providers/fallback.ts';
import { renderMarkdownReport } from './reporter.ts';
import type { TriageItemResult, TriageReport } from './types.ts';

export interface TriageRunOptions {
  resultsFilePath?: string;
  outputJsonPath?: string;
  outputMarkdownPath?: string;
}

const DEFAULT_RESULTS_FILE = 'test-results/playwright-results.json';
const DEFAULT_OUTPUT_JSON = 'reports/triage-report.json';
const DEFAULT_OUTPUT_MD = 'reports/triage-report.md';

/**
 * Collects actual Playwright failure evidence, invokes the configured AI provider
 * (or explicitly labeled fallback), and persists structured JSON + Markdown reports.
 */
export async function runTriageAgent(options: TriageRunOptions = {}): Promise<TriageReport> {
  const resultsFilePath = options.resultsFilePath || DEFAULT_RESULTS_FILE;
  const outputJsonPath = path.resolve(process.cwd(), options.outputJsonPath || DEFAULT_OUTPUT_JSON);
  const outputMarkdownPath = path.resolve(
    process.cwd(),
    options.outputMarkdownPath || DEFAULT_OUTPUT_MD
  );

  const collected = collectPlaywrightFailures(resultsFilePath);
  const { provider, configurationNotice } = resolveTriageProvider();
  const fallbackClassifier = new RuleBasedFallbackClassifier();

  if (configurationNotice) {
    console.warn(`\n[Triage Setup Notice]\n${configurationNotice}\n`);
  }

  const results: TriageItemResult[] = [];

  for (const failure of collected.failures) {
    try {
      const classification = await provider.analyzeFailure(failure);
      results.push({
        ...classification,
        testFile: failure.testFile,
        testType: failure.testType,
        durationMs: failure.durationMs,
        analysisSource: provider.info.analysisSource,
        provider: provider.info.provider,
        model: provider.info.model,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(
        `[Triage Provider Warning] AI analysis failed for "${failure.testName}": ${message}. Falling back to RULE_BASED_FALLBACK.`
      );
      const fallbackResult = await fallbackClassifier.analyzeFailure(failure);
      results.push({
        ...fallbackResult,
        testFile: failure.testFile,
        testType: failure.testType,
        durationMs: failure.durationMs,
        analysisSource: fallbackClassifier.info.analysisSource,
        provider: fallbackClassifier.info.provider,
        model: fallbackClassifier.info.model,
        fallbackReason: message,
      });
    }
  }

  const report: TriageReport = {
    generatedAt: new Date().toISOString(),
    advisoryNotice:
      'Playwright assertions are the source of truth for test pass/fail outcomes. Triage classifications are advisory for QA Lead review.',
    sourceResultsFile: collected.sourceResultsFile,
    configuredProvider: provider.info,
    runSummary: collected.runSummary,
    totalFailuresAnalyzed: results.length,
    results,
  };

  fs.mkdirSync(path.dirname(outputJsonPath), { recursive: true });
  fs.mkdirSync(path.dirname(outputMarkdownPath), { recursive: true });
  fs.writeFileSync(outputJsonPath, JSON.stringify(report, null, 2), 'utf8');
  fs.writeFileSync(outputMarkdownPath, renderMarkdownReport(report), 'utf8');

  return report;
}
