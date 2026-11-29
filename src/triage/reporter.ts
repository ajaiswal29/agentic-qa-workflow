import type { TriageReport } from './types.ts';

/**
 * Formats a TriageReport into a concise, QA-Lead-ready Markdown document.
 */
export function renderMarkdownReport(report: TriageReport): string {
  const lines: string[] = [
    '# Playwright Failure Triage Report',
    '',
    `> **Advisory Notice:** ${report.advisoryNotice}`,
    '',
    '## Run Metadata',
    '',
    `- **Generated At:** ${report.generatedAt}`,
    `- **Source Results File:** \`${report.sourceResultsFile}\``,
    `- **Triage Mode:** \`${report.configuredProvider.analysisSource}\` (${report.configuredProvider.provider} / \`${report.configuredProvider.model}\`)`,
    `- **Execution Summary:** ${report.runSummary.passed} passed, ${report.runSummary.failed} failed, ${report.runSummary.flaky} flaky, ${report.runSummary.skipped} skipped (${report.runSummary.total} total, ${report.runSummary.durationMs}ms)`,
    `- **Failures Analyzed:** ${report.totalFailuresAnalyzed}`,
    '',
  ];

  if (report.results.length === 0) {
    lines.push(
      '## Result',
      '',
      'No failed or unexpected test executions were found in the latest Playwright JSON report.',
      ''
    );
    return lines.join('\n');
  }

  lines.push(
    '## Summary Table',
    '',
    '| Test Name | Type | Category | Severity | Confidence | Source | Human Review |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |'
  );

  for (const item of report.results) {
    lines.push(
      `| ${item.testName} | ${item.testType} | \`${item.failureCategory}\` | ${item.severity} | ${item.confidenceScore}% | \`${item.analysisSource}\` | ${item.humanReviewRequired ? 'Required' : 'Optional'} |`
    );
  }

  lines.push('', '## Detailed Failure Analysis', '');

  report.results.forEach((item, index) => {
    lines.push(
      `### ${index + 1}. ${item.testName}`,
      '',
      `- **Test File:** \`${item.testFile}\` (${item.testType})`,
      `- **Duration:** ${item.durationMs}ms`,
      `- **Classification:** \`${item.failureCategory}\` | **Severity:** ${item.severity} | **Confidence:** ${item.confidenceScore}%`,
      `- **Analysis Provenance:** \`${item.analysisSource}\` (${item.provider} / \`${item.model}\`)`,
      `- **Human Review Required:** ${item.humanReviewRequired ? 'Yes' : 'No'}`,
      ...(item.fallbackReason ? [`- **Fallback Reason:** ${item.fallbackReason}`] : []),
      '',
      '**QA Lead Summary**',
      '',
      item.explanation,
      '',
      '**Observed Evidence**',
      '',
      ...item.evidence.map((ev) => `- ${ev}`),
      '',
      '**Root Cause Hypothesis**',
      '',
      item.rootCauseHypothesis,
      '',
      '**Recommended Next Action**',
      '',
      item.recommendedNextAction,
      ''
    );
  });

  return lines.join('\n');
}
