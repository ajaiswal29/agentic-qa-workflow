import { expect, test } from '@playwright/test';

interface SearchProduct {
  id: number;
  name: string;
  description: string;
  price: number;
}

interface SearchResponse {
  status: string;
  data: SearchProduct[];
}

test.describe('Product Search API', () => {
  test('GET /rest/products/search?q=apple returns matching apple products', async ({ request }) => {
    const response = await request.get('/rest/products/search', {
      params: { q: 'apple' },
    });

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = (await response.json()) as SearchResponse;
    expect(body.status).toBe('success');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    const hasAppleMatch = body.data.some((item) =>
      `${item.name} ${item.description}`.toLowerCase().includes('apple')
    );
    expect(hasAppleMatch).toBe(true);
  });

  test('GET /rest/products/search?q= returns full catalog matching /api/Products', async ({ request }) => {
    const [searchRes, catalogRes] = await Promise.all([
      request.get('/rest/products/search?q='),
      request.get('/api/Products'),
    ]);

    expect(searchRes.status()).toBe(200);
    expect(catalogRes.status()).toBe(200);

    const searchBody = (await searchRes.json()) as SearchResponse;
    const catalogBody = (await catalogRes.json()) as SearchResponse;

    expect(searchBody.status).toBe('success');
    expect(searchBody.data.length).toBe(catalogBody.data.length);
  });

  test('GET /rest/products/search without query parameter returns non-empty catalog', async ({ request }) => {
    const response = await request.get('/rest/products/search');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = (await response.json()) as SearchResponse;
    expect(body.status).toBe('success');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
  });

  test('GET /rest/products/search returns empty data array for unmatched and special-character queries', async ({ request }) => {
    for (const query of ['no_such_product_9999', '!@#$%^&*']) {
      const response = await request.get('/rest/products/search', {
        params: { q: query },
      });

      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('application/json');

      const body = (await response.json()) as SearchResponse;
      expect(body.status).toBe('success');
      expect(body.data).toEqual([]);
    }
  });
});
