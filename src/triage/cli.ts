import { runTriageAgent } from './agent.ts';

async function main(): Promise<void> {
  const resultsFilePath = process.argv[2] || 'test-results/playwright-results.json';
  const report = await runTriageAgent({ resultsFilePath });

  console.log('=== AI Failure Triage Complete ===');
  console.log(`Source Results : ${report.sourceResultsFile}`);
  console.log(
    `Execution Stats: ${report.runSummary.passed} passed, ${report.runSummary.failed} failed, ${report.runSummary.skipped} skipped`
  );
  console.log(
    `Triage Engine  : ${report.configuredProvider.analysisSource} (${report.configuredProvider.provider} / ${report.configuredProvider.model})`
  );
  console.log(`Failures Found : ${report.totalFailuresAnalyzed}`);

  for (const item of report.results) {
    console.log(
      ` - [${item.analysisSource}] ${item.testName} => ${item.failureCategory} (${item.severity}, ${item.confidenceScore}% confidence, humanReview=${item.humanReviewRequired})`
    );
  }

  console.log('Reports written: reports/triage-report.json, reports/triage-report.md');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Triage failed: ${message}`);
  process.exitCode = 1;
});
