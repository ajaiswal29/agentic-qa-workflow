# AI Failure Triage — Evaluation & Limitations

## 1. Objective

Evaluate the usefulness of AI-assisted failure triage in identifying likely test issues versus potential product defects, while maintaining transparency, traceability, and human oversight.

## 2. Evaluation Criteria

| Criteria | Evaluation Approach |
|---|---|
| Classification Accuracy | Compare AI classification with QA-reviewed outcomes |
| Confidence | Assess whether confidence reflects the quality of evidence |
| Recommendation Quality | Review whether suggested next steps are actionable |
| Evidence Traceability | Ensure recommendations are linked to test logs and failure evidence |
| Resilience | Verify fallback behavior during AI provider failures |
| Transparency | Display actual analysis source (AI or fallback) |

## 3. Failure Classification

The triage engine currently supports classifications such as:

- TEST_ISSUE: Likely test assertion, test data, test setup, or automation-related problem.
- PRODUCT_BUG: Potential application behavior defect requiring investigation.
- ENVIRONMENT_ISSUE: Potential infrastructure, configuration, or dependency issue, where supported by evidence.

Classification is advisory and should not be treated as a confirmed root cause.

## 4. Confidence & Human Oversight

- Confidence is an AI-generated assessment, not a statistically validated probability.
- High confidence does not guarantee correctness.
- Human review remains an important part of QA decision-making.
- Release decisions should be based on reviewed evidence and appropriate testing.

## 5. Fallback Strategy

When the AI provider is unavailable, the workflow uses a rule-based fallback.

The report should explicitly identify the analysis source so that fallback output is not presented as AI-generated analysis.

## 6. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Incorrect classification | QA review and evidence validation |
| AI hallucination | Ground analysis in test execution evidence |
| Provider outage | Rule-based fallback |
| Misleading confidence | Treat confidence as a heuristic, not a guarantee |
| Incomplete evidence | Flag limitations and avoid definitive conclusions |
| Automated release decision risk | Dashboard advisory only; no automated release approval |

## 7. Current Demo Evaluation

The demo includes an intentionally isolated assertion mismatch involving the expected and observed promotional price of Apple Juice.

The current AI analysis classified the failure as TEST_ISSUE with Low severity and 98% confidence, suggesting that the assertion expectation may need review.

This is a demonstration result for one isolated failure and does not establish overall AI classification accuracy.

## 8. Evaluation Limitations

- The current demo uses a very small sample of failures.
- No statistically meaningful accuracy benchmark has been established.
- AI-generated confidence is not calibrated against a labeled dataset.
- Classification should be validated against QA-confirmed ground truth.
- AI provider availability, response latency, and cost may vary.

## 9. Future Improvements

- Build a labeled failure dataset with QA-confirmed classifications.
- Measure precision, recall, F1 score, and classification accuracy.
- Evaluate confidence calibration.
- Add Jira integration for defect and test-issue correlation.
- Analyze recurring failures across historical executions.
- Add feedback mechanisms to improve triage prompts and evaluation quality.

## 10. Conclusion

AI-assisted triage can help prioritize failure investigation and provide actionable insights. Its value depends on evidence quality, evaluation against verified outcomes, transparency, and human oversight.
