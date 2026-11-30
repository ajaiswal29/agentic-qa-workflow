import type { TestPlan } from './planner-agent.ts';

export interface DesignedTestCase {
  id: string;
  title: string;
  type: 'positive' | 'negative' | 'boundary';
  priority: 'high' | 'medium' | 'low';
  steps: string[];
  expectedResult: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

export async function designTestCases(
  plan: TestPlan
): Promise<DesignedTestCase[]> {
  const apiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

  if (!apiKey.trim()) {
    throw new Error('Gemini API key is not configured.');
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const prompt = `
You are an expert QA Test Design Agent.

Based on the following QA plan, generate detailed test cases.

QA PLAN:
${JSON.stringify(plan, null, 2)}

Requirements:
- Generate at least 15 test cases.
- Include positive, negative and boundary scenarios.
- Prioritize test cases using high, medium and low.
- Each test case must have clear, executable steps.
- Expected results must be specific and verifiable.
- Do not invent application features.

Return ONLY valid JSON array using this structure:

[
  {
    "id": "TC-001",
    "title": "Test title",
    "type": "positive",
    "priority": "high",
    "steps": ["Step 1", "Step 2"],
    "expectedResult": "Expected result"
  }
]
`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
    }),
  });

  const data = (await response.json()) as GeminiResponse;

  if (!response.ok) {
    throw new Error(
      `Gemini API error (${response.status}): ${
        data.error?.message || response.statusText
      }`
    );
  }

  const result = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!result) {
    throw new Error('Gemini returned an empty test design response.');
  }

  return JSON.parse(result) as DesignedTestCase[];
}