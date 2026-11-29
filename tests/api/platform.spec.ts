import { expect, test } from '@playwright/test';

interface QuantityItem {
  id: number;
  ProductId: number;
  quantity: number;
  limitPerUser: number | null;
}

interface SecurityQuestion {
  id: number;
  question: string;
}

interface LanguageItem {
  key: string;
  lang: string;
  shortKey: string;
}

test.describe('Catalog Inventory & Platform Metadata APIs', () => {
  test('GET /api/Quantitys returns valid product inventory entries', async ({ request }) => {
    const response = await request.get('/api/Quantitys');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = (await response.json()) as { status: string; data: QuantityItem[] };
    expect(body.status).toBe('success');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    expect(body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        ProductId: expect.any(Number),
        quantity: expect.any(Number),
      })
    );
  });

  test('GET /api/SecurityQuestions returns non-empty list of security questions', async ({ request }) => {
    const response = await request.get('/api/SecurityQuestions');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = (await response.json()) as { status: string; data: SecurityQuestion[] };
    expect(body.status).toBe('success');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    expect(body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        question: expect.any(String),
      })
    );
    expect(body.data[0].question.trim().length).toBeGreaterThan(0);
  });

  test('GET /rest/languages and GET /rest/admin/application-version return valid metadata', async ({ request }) => {
    const [langRes, versionRes] = await Promise.all([
      request.get('/rest/languages'),
      request.get('/rest/admin/application-version'),
    ]);

    expect(langRes.status()).toBe(200);
    expect(langRes.headers()['content-type']).toContain('application/json');
    const languages = (await langRes.json()) as LanguageItem[];
    expect(Array.isArray(languages)).toBe(true);
    expect(languages.length).toBeGreaterThan(0);
    expect(languages[0]).toEqual(
      expect.objectContaining({
        key: expect.any(String),
        lang: expect.any(String),
        shortKey: expect.any(String),
      })
    );

    expect(versionRes.status()).toBe(200);
    expect(versionRes.headers()['content-type']).toContain('application/json');
    const versionBody = (await versionRes.json()) as { version: string };
    expect(typeof versionBody.version).toBe('string');
    expect(versionBody.version.trim().length).toBeGreaterThan(0);
  });
});
