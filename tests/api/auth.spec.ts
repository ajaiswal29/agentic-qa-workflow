import { expect, test } from '@playwright/test';
import { createUniqueEmail, loginUser, registerUser } from './helpers/auth';

test.describe('Authentication & User Registration API', () => {
  test('POST /api/Users registers a new customer account with expected fields', async ({ request }) => {
    const email = createUniqueEmail('qa_reg');
    const createdUser = await registerUser(request, email, 'QaTestPassword123!');

    expect(createdUser).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        email,
        role: 'customer',
        isActive: true,
      })
    );
  });

  test('POST /api/Users rejects duplicate email registration with 400 validation error', async ({ request }) => {
    const email = createUniqueEmail('qa_dup');
    const password = 'QaTestPassword123!';

    await registerUser(request, email, password);

    const duplicateResponse = await request.post('/api/Users', {
      data: {
        email,
        password,
        passwordRepeat: password,
      },
    });

    expect(duplicateResponse.status()).toBe(400);
    expect(duplicateResponse.headers()['content-type']).toContain('application/json');

    const body = (await duplicateResponse.json()) as {
      message: string;
      errors: Array<{ field: string; message: string }>;
    };
    expect(body.message).toBe('Validation error');
    expect(body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'email',
          message: 'email must be unique',
        }),
      ])
    );
  });

  test('POST /rest/user/login authenticates a valid user and returns JWT token and basket ID', async ({ request }) => {
    const email = createUniqueEmail('qa_login');
    const password = 'QaTestPassword123!';
    await registerUser(request, email, password);

    const session = await loginUser(request, email, password);

    expect(typeof session.token).toBe('string');
    expect(session.token.split('.')).toHaveLength(3);
    expect(typeof session.bid).toBe('number');
    expect(session.bid).toBeGreaterThan(0);
    expect(session.umail).toBe(email);
  });

  test('POST /rest/user/login rejects invalid credentials with 401', async ({ request }) => {
    const response = await request.post('/rest/user/login', {
      data: {
        email: 'nonexistent_qa_user@example.com',
        password: 'WrongPassword123!',
      },
    });

    expect(response.status()).toBe(401);
    expect(response.headers()['content-type']).toContain('text/html');
    expect(await response.text()).toContain('Invalid email or password.');
  });

  test('POST /rest/user/login rejects missing credentials payload with 401', async ({ request }) => {
    const response = await request.post('/rest/user/login', {
      data: {},
    });

    expect(response.status()).toBe(401);
    expect(await response.text()).toContain('Invalid email or password.');
  });
});
