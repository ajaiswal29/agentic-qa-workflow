
export interface TestPlan {
  businessFlow: string;
  objectives: string[];
  scope: string[];
  risks: string[];
  scenarios: string[];
  testData: string[];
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

export async function planBusinessFlow(
  businessFlow: string
): Promise<TestPlan> {
  const apiKey =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";

  if (!apiKey.trim()) {
    throw new Error("Gemini API key is not configured.");
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const prompt = `
You are an experienced QA Lead and AI QA Planning Agent.

Analyze this end-to-end business flow:

${businessFlow}

Create a structured QA test plan covering:
- Testing objectives
- In-scope testing
- Business and technical risks
- High-level test scenarios covering positive, negative and boundary cases
- Required test data

Return ONLY valid JSON in this structure:

{
  "businessFlow": "...",
  "objectives": ["..."],
  "scope": ["..."],
  "risks": ["..."],
  "scenarios": ["..."],
  "testData": ["..."]
}

Do not invent application features.
`;

 let data: GeminiResponse = {};

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`Gemini planning request: attempt ${attempt}/${maxAttempts}...`);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
        }),
      });

      data = (await response.json()) as GeminiResponse;

      if (response.ok) {
        console.log("Gemini planning response received.");
        break;
      }

      if (response.status !== 503 && response.status !== 429) {
        throw new Error(
          `Gemini API error (${response.status}): ${
            data.error?.message || response.statusText
          }`
        );
      }

      if (attempt === maxAttempts) {
        throw new Error(
          `Gemini API unavailable after ${maxAttempts} attempts: ${
            data.error?.message || response.statusText
          }`
        );
      }

      const delay = attempt * 2000;

      console.log(
        `Gemini temporarily unavailable (${response.status}). Retry ${attempt}/${maxAttempts - 1} in ${delay / 1000}s...`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error(
          `Gemini API request timed out after 45 seconds (attempt ${attempt}).`
        );
      }

      throw error;
    }
  }

  const result = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!result) {
    throw new Error("Gemini returned an empty planning response.");
  }

  return JSON.parse(result) as TestPlan;
}