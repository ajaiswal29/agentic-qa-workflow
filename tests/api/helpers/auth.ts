import { APIRequestContext, expect } from '@playwright/test';

export interface RegisteredUser {
  id: number;
  email: string;
  role: string;
  isActive: boolean;
}

export interface AuthSession {
  token: string;
  bid: number;
  umail: string;
}

/** Generates a unique customer email address so parallel API tests stay isolated. */
export function createUniqueEmail(prefix = 'qa_api'): string {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomSuffix}@example.com`;
}

/** Registers a fresh customer account via POST /api/Users and verifies creation. */
export async function registerUser(
  request: APIRequestContext,
  email: string,
  password: string
): Promise<RegisteredUser> {
  const response = await request.post('/api/Users', {
    data: {
      email,
      password,
      passwordRepeat: password,
      securityQuestion: {
        id: 1,
        question: 'Your eldest siblings middle name?',
      },
      securityAnswer: 'TestAnswer',
    },
  });

  expect(response.status()).toBe(201);
  const body = (await response.json()) as { status: string; data: RegisteredUser };
  expect(body.status).toBe('success');
  return body.data;
}

/** Logs in an existing user via POST /rest/user/login and returns token and basket ID. */
export async function loginUser(
  request: APIRequestContext,
  email: string,
  password: string
): Promise<AuthSession> {
  const response = await request.post('/rest/user/login', {
    data: { email, password },
  });

  expect(response.status()).toBe(200);
  const body = (await response.json()) as { authentication: AuthSession };
  return body.authentication;
}

/** Registers a unique customer and logs them in for isolated authenticated tests. */
export async function registerAndLogin(
  request: APIRequestContext,
  prefix = 'qa_api'
): Promise<{ email: string; password: string; session: AuthSession }> {
  const email = createUniqueEmail(prefix);
  const password = 'QaTestPassword123!';
  await registerUser(request, email, password);
  const session = await loginUser(request, email, password);
  return { email, password, session };
}
