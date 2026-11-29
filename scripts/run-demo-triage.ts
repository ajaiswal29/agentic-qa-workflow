import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { runTriageAgent } from '../src/triage/agent.ts';

async function main(): Promise<void> {
  console.log('1) Running isolated demo failure test (tests/demo/triage-demo.spec.ts)...');

  const playwrightCli = path.resolve(process.cwd(), 'node_modules/@playwright/test/cli.js');
  const pwResult = spawnSync(
    process.execPath,
    [playwrightCli, 'test', '--project=demo'],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        INCLUDE_DEMO_FAILURE: '1',
      },
    }
  );

  const resultsPath = path.resolve(process.cwd(), 'test-results/playwright-results.json');
  if (!fs.existsSync(resultsPath)) {
    throw new Error(
      `Expected Playwright JSON report at ${resultsPath}, but it was not generated (exit code ${pwResult.status}).`
    );
  }

  console.log(
    `\n2) Playwright demo run finished (exit code ${pwResult.status ?? 'unknown'}). Running failure triage against real execution evidence...`
  );

  const report = await runTriageAgent({
    resultsFilePath: 'test-results/playwright-results.json',
  });

  console.log('\n=== Demo Triage Summary ===');
  console.log(
    `Engine  : ${report.configuredProvider.analysisSource} (${report.configuredProvider.provider} / ${report.configuredProvider.model})`
  );
  console.log(`Analyzed: ${report.totalFailuresAnalyzed} failure(s)`);
  for (const item of report.results) {
    console.log(
      ` - ${item.testName} => ${item.failureCategory} (${item.severity}, ${item.confidenceScore}% confidence)`
    );
    console.log(`   Summary: ${item.explanation}`);
  }
  console.log('Artifacts: reports/triage-report.json, reports/triage-report.md');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Demo triage workflow failed: ${message}`);
  process.exitCode = 1;
});
