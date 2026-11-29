import { expect, test } from '@playwright/test';

interface Product {
  id: number;
  name: string;
  price: number;
  description?: string;
  deluxePrice?: number;
  image?: string;
}

interface ProductsResponse {
  status: string;
  data: Product[];
}

interface SingleProductResponse {
  status: string;
  data: Product;
}

test.describe('Products API', () => {
  test('GET /api/Products returns a non-empty product catalog', async ({ request }) => {
    const response = await request.get('/api/Products');

    expect(
      response.status(),
      `Expected 200 OK from /api/Products, received ${response.status()}`
    ).toBe(200);

    const body = (await response.json()) as ProductsResponse;

    expect(body.status).toBe('success');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);

    const firstProduct = body.data[0];
    expect(firstProduct).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        name: expect.any(String),
        price: expect.any(Number),
      })
    );
  });

  test('GET /api/Products returns valid field types and non-negative prices for all items', async ({ request }) => {
    const response = await request.get('/api/Products');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = (await response.json()) as ProductsResponse;
    expect(body.status).toBe('success');
    expect(body.data.length).toBeGreaterThan(0);

    for (const product of body.data) {
      expect(typeof product.id).toBe('number');
      expect(product.id).toBeGreaterThan(0);
      expect(typeof product.name).toBe('string');
      expect(product.name.trim().length).toBeGreaterThan(0);
      expect(typeof product.price).toBe('number');
      expect(product.price).toBeGreaterThanOrEqual(0);
      expect(typeof product.description).toBe('string');
      expect(
  product.image === null || typeof product.image === 'string'
).toBeTruthy();
    }
  });

  test('GET /api/Products/:id returns detailed record for an existing product', async ({ request }) => {
    const response = await request.get('/api/Products/1');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');

    const body = (await response.json()) as SingleProductResponse;
    expect(body.status).toBe('success');
    expect(body.data).toEqual(
      expect.objectContaining({
        id: 1,
        name: expect.any(String),
        description: expect.any(String),
        price: expect.any(Number),
        image: expect.any(String),
      })
    );
  });

  test('GET /api/Products/:id returns 404 Not Found for nonexistent or non-numeric IDs', async ({ request }) => {
    for (const invalidId of ['999999', 'abc']) {
      const response = await request.get(`/api/Products/${invalidId}`);

      expect(response.status()).toBe(404);
      expect(response.headers()['content-type']).toContain('application/json');

      const body = (await response.json()) as { message: string; errors: unknown[] };
      expect(body.message).toBe('Not Found');
      expect(Array.isArray(body.errors)).toBe(true);
    }
  });

  test('GET /rest/products/:id/reviews returns reviews array for existing and nonexistent products', async ({ request }) => {
    const existingRes = await request.get('/rest/products/1/reviews');
    expect(existingRes.status()).toBe(200);
    expect(existingRes.headers()['content-type']).toContain('application/json');

    const existingBody = (await existingRes.json()) as { status: string; data: unknown[] };
    expect(existingBody.status).toBe('success');
    expect(Array.isArray(existingBody.data)).toBe(true);

    const missingRes = await request.get('/rest/products/999999/reviews');
    expect(missingRes.status()).toBe(200);
    const missingBody = (await missingRes.json()) as { status: string; data: unknown[] };
    expect(missingBody.status).toBe('success');
    expect(missingBody.data).toEqual([]);
  });
});
