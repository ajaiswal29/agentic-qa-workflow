import { expect, test } from '@playwright/test';
import { registerAndLogin } from './helpers/auth';

interface BasketProduct {
  id: number;
  name: string;
  price: number;
  BasketItem?: {
    id: number;
    quantity: number;
  };
}

interface BasketResponse {
  status: string;
  data: {
    id: number;
    UserId: number;
    Products: BasketProduct[];
  };
}

interface BasketItemResponse {
  status: string;
  data: {
    id: number;
    ProductId: number;
    BasketId: string | number;
    quantity: number;
  };
}

test.describe('Basket API', () => {
  test('GET /rest/basket/:id rejects unauthenticated access with 401', async ({ request }) => {
    const response = await request.get('/rest/basket/1');

    expect(response.status()).toBe(401);
    expect(await response.text()).toContain('UnauthorizedError');
  });

  test('POST /api/BasketItems rejects unauthenticated access with 401', async ({ request }) => {
    const response = await request.post('/api/BasketItems', {
      data: {
        ProductId: 1,
        BasketId: '1',
        quantity: 1,
      },
    });

    expect(response.status()).toBe(401);
    expect(await response.text()).toContain('UnauthorizedError');
  });

  test('Authenticated customer can inspect basket and add a product', async ({ request }) => {
    const { session } = await registerAndLogin(request, 'qa_basket_add');
    const authHeaders = { Authorization: `Bearer ${session.token}` };

    const initialBasketRes = await request.get(`/rest/basket/${session.bid}`, {
      headers: authHeaders,
    });
    expect(initialBasketRes.status()).toBe(200);
    const initialBasket = (await initialBasketRes.json()) as BasketResponse;
    expect(initialBasket.status).toBe('success');
    expect(initialBasket.data.id).toBe(session.bid);
    expect(initialBasket.data.Products).toEqual([]);

    const addRes = await request.post('/api/BasketItems', {
      headers: authHeaders,
      data: {
        ProductId: 1,
        BasketId: String(session.bid),
        quantity: 1,
      },
    });
    expect(addRes.status()).toBe(200);
    const addedItem = (await addRes.json()) as BasketItemResponse;
    expect(addedItem.status).toBe('success');
    expect(addedItem.data.ProductId).toBe(1);
    expect(addedItem.data.quantity).toBe(1);

    const updatedBasketRes = await request.get(`/rest/basket/${session.bid}`, {
      headers: authHeaders,
    });
    expect(updatedBasketRes.status()).toBe(200);
    const updatedBasket = (await updatedBasketRes.json()) as BasketResponse;
    expect(updatedBasket.data.Products).toHaveLength(1);
    expect(updatedBasket.data.Products[0].id).toBe(1);

    // Clean up test item
    const cleanupRes = await request.delete(`/api/BasketItems/${addedItem.data.id}`, {
      headers: authHeaders,
    });
    expect(cleanupRes.status()).toBe(200);
  });

  test('Authenticated customer can update basket item quantity and delete the item', async ({ request }) => {
    const { session } = await registerAndLogin(request, 'qa_basket_upd');
    const authHeaders = { Authorization: `Bearer ${session.token}` };

    const addRes = await request.post('/api/BasketItems', {
      headers: authHeaders,
      data: {
        ProductId: 1,
        BasketId: String(session.bid),
        quantity: 1,
      },
    });
    expect(addRes.status()).toBe(200);
    const added = (await addRes.json()) as BasketItemResponse;

    const updateRes = await request.put(`/api/BasketItems/${added.data.id}`, {
      headers: authHeaders,
      data: { quantity: 3 },
    });
    expect(updateRes.status()).toBe(200);
    const updated = (await updateRes.json()) as BasketItemResponse;
    expect(updated.status).toBe('success');
    expect(updated.data.quantity).toBe(3);

    const deleteRes = await request.delete(`/api/BasketItems/${added.data.id}`, {
      headers: authHeaders,
    });
    expect(deleteRes.status()).toBe(200);

    const afterDeleteRes = await request.get(`/rest/basket/${session.bid}`, {
      headers: authHeaders,
    });
    expect(afterDeleteRes.status()).toBe(200);
    const afterDelete = (await afterDeleteRes.json()) as BasketResponse;
    expect(afterDelete.data.Products).toEqual([]);
  });
});
