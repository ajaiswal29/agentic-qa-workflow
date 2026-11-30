
import { mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

import { planBusinessFlow } from '../agents/planner-agent.ts';
import { designTestCases } from '../agents/test-designer-agent.ts';

async function runAgenticWorkflow() {
  const businessFlow = `
  OWASP Juice Shop customer purchase journey:
  1. Register a customer account.
  2. Log in.
  3. Browse and select a product.
  4. Add the product to the basket.
  5. Checkout.
  6. Verify order completion.
  `;

  console.log('\n=== QA PLANNER AGENT ===');
  const plan = await planBusinessFlow(businessFlow);
  console.log('QA plan generated.');

  console.log('\n=== TEST DESIGNER AGENT ===');
  const testCases = await designTestCases(plan);
  console.log(`${testCases.length} test cases generated.`);

  await mkdir('artifacts', { recursive: true });

  await writeFile(
    'artifacts/qa-plan.json',
    JSON.stringify(plan, null, 2),
    'utf-8'
  );

  await writeFile(
    'artifacts/designed-test-cases.json',
    JSON.stringify(testCases, null, 2),
    'utf-8'
  );

  const reviewPackage = {
    status: 'PENDING_HUMAN_APPROVAL',
    generatedAt: new Date().toISOString(),
    businessFlow,
    plan,
    testCases,
    approvalRequired: true,
    executionAllowed: false,
  };

  await writeFile(
    'artifacts/human-review.json',
    JSON.stringify(reviewPackage, null, 2),
    'utf-8'
  );

  console.log('\n=== HUMAN REVIEW CHECKPOINT ===');
  console.log('\nAI-generated QA plan and test cases are ready for review.');
  console.log(`Total test cases: ${testCases.length}`);
  console.log('Review artifact: artifacts/human-review.json');

  const rl = createInterface({ input: stdin, output: stdout });

  const answer = await rl.question(
    '\nQA Reviewer: Approve the generated test cases? (Y/N): '
  );

  rl.close();

  const approved = answer.trim().toLowerCase() === 'y';

  const finalReviewPackage = {
    ...reviewPackage,
    status: approved ? 'APPROVED' : 'REJECTED',
    reviewedAt: new Date().toISOString(),
    reviewedBy: 'Human QA Reviewer',
    approvalRequired: true,
    executionAllowed: approved,
  };

  await writeFile(
    'artifacts/human-review.json',
    JSON.stringify(finalReviewPackage, null, 2),
    'utf-8'
  );

    if (approved) {
    console.log('\n=== EXECUTION ORCHESTRATOR ===');
    console.log('Human approval received. Starting existing test suites.');

    const { execSync } = await import('node:child_process');

        try {
      console.log('\n--- FULL API + UI TEST SUITE ---');
      execSync('npm run test', { stdio: 'inherit' });
    } catch (error) {
      console.log('Full test suite completed with failures.');
    }

    console.log('\n=== AI TRIAGE ===');
    try {
      execSync('npm run triage', { stdio: 'inherit' });
    } catch (error) {
      console.error('Triage stage failed.');
    }

    console.log('\nExecution and triage stages finished.');
  } else {
    console.log('\nHuman review REJECTED.');
    console.log('Test execution remains blocked.');
  }

  console.log('\n=== REVIEW RESULT ===');
  console.log(`Status: ${finalReviewPackage.status}`);
  console.log(`Execution Allowed: ${finalReviewPackage.executionAllowed}`);
  console.log('- artifacts/human-review.json');
}

runAgenticWorkflow().catch((error) => {
  console.error('Agentic workflow failed:', error);
  process.exitCode = 1;
});
