# OWASP Juice Shop — Verified API Test Notes (Phase 2)

Target Base URL: `https://juice-shop.herokuapp.com/`  
Verified Application Version (`GET /rest/admin/application-version`): `20.4.0-SNAPSHOT`

---

## Verified Endpoints & Contracts

### 1. Products & Inventory
| Endpoint | Method | Verified Status | Content-Type | Observed Contract |
| :--- | :--- | :--- | :--- | :--- |
| `/api/Products` | `GET` | `200` | `application/json` | `{ status: "success", data: Product[] }` (46 items observed; includes `id`, `name`, `description`, `price`, `deluxePrice`, `image`, `alternateImages`) |
| `/api/Products/:id` | `GET` | `200` | `application/json` | `{ status: "success", data: Product }` (verified for `id=1`) |
| `/api/Products/999999`, `/api/Products/abc` | `GET` | `404` | `application/json` | `{ message: "Not Found", errors: [] }` |
| `/rest/products/:id/reviews` | `GET` | `200` | `application/json` | `{ status: "success", data: Review[] }`; returns `data: []` for nonexistent product ID `999999` |
| `/api/Quantitys` | `GET` | `200` | `application/json` | `{ status: "success", data: Quantity[] }` (includes `id`, `ProductId`, `quantity`, `limitPerUser`) |

### 2. Product Search
| Endpoint | Method | Verified Status | Content-Type | Observed Contract |
| :--- | :--- | :--- | :--- | :--- |
| `/rest/products/search?q=apple` | `GET` | `200` | `application/json` | `{ status: "success", data: Product[] }` (3 matching items observed) |
| `/rest/products/search?q=` | `GET` | `200` | `application/json` | `{ status: "success", data: Product[] }` (returns all 46 catalog items) |
| `/rest/products/search` | `GET` | `200` | `application/json` | `{ status: "success", data: Product[] }` (defaults to full catalog) |
| `/rest/products/search?q=no_such_product_9999` | `GET` | `200` | `application/json` | `{ status: "success", data: [] }` |
| `/rest/products/search?q=%21%40%23%24%25%5E%26%2A` | `GET` | `200` | `application/json` | `{ status: "success", data: [] }` |

### 3. Registration & Authentication
| Endpoint | Method | Verified Status | Content-Type | Observed Contract |
| :--- | :--- | :--- | :--- | :--- |
| `/api/Users` | `POST` | `201` | `application/json` | `{ status: "success", data: { id, email, role: "customer", isActive: true, ... } }` |
| `/api/Users` (duplicate email) | `POST` | `400` | `application/json` | `{ message: "Validation error", errors: [{ field: "email", message: "email must be unique" }] }` |
| `/rest/user/login` (valid creds) | `POST` | `200` | `application/json` | `{ authentication: { token, bid, umail } }` (`token` is a 3-part JWT; `bid` is numeric basket ID) |
| `/rest/user/login` (invalid / `{}` creds) | `POST` | `401` | `text/html` | Plain text body `"Invalid email or password."` |

### 4. Basket Operations
| Endpoint | Method | Verified Status | Content-Type | Observed Contract |
| :--- | :--- | :--- | :--- | :--- |
| `/rest/basket/:bid` (unauthenticated) | `GET` | `401` | `text/html` | HTML error containing `"UnauthorizedError: No Authorization header was found"` |
| `/rest/basket/:bid` (Bearer token) | `GET` | `200` | `application/json` | `{ status: "success", data: { id, UserId, Products: [...] } }` |
| `/api/BasketItems` (unauthenticated) | `POST` | `401` | `text/html` | HTML error containing `"UnauthorizedError: No Authorization header was found"` |
| `/api/BasketItems` (Bearer token) | `POST` | `200` | `application/json` | `{ status: "success", data: { id, ProductId, BasketId, quantity } }` |
| `/api/BasketItems/:id` (Bearer token) | `PUT` | `200` | `application/json` | `{ status: "success", data: { id, ProductId, BasketId, quantity } }` |
| `/api/BasketItems/:id` (Bearer token) | `DELETE` | `200` | `application/json` | `{ status: "success", data: {} }` |

### 5. Platform Metadata
| Endpoint | Method | Verified Status | Content-Type | Observed Contract |
| :--- | :--- | :--- | :--- | :--- |
| `/api/SecurityQuestions` | `GET` | `200` | `application/json` | `{ status: "success", data: SecurityQuestion[] }` |
| `/rest/languages` | `GET` | `200` | `application/json` | Array of `{ key, lang, icons, shortKey, percentage, gauge }` |
| `/rest/admin/application-version` | `GET` | `200` | `application/json` | `{ version: string }` |

---

## Notable Intentionally Vulnerable / Unexpected Behaviors Observed

1. **Permissive server-side user creation (`POST /api/Users`)**: Sending `{}` or a malformed email like `"not-an-email"` with a 2-character password returns `201 Created` (`email: null` when omitted) rather than `400 Bad Request`. Only duplicate `email` values are rejected by the database uniqueness constraint (`400`, `"email must be unique"`). Tests do **not** assume malformed registration payloads return `400`.
2. **Non-JSON `401` responses**: `POST /rest/user/login` (invalid/missing credentials) and unauthenticated `/rest/basket/:id` or `/api/BasketItems` requests return `401` with `Content-Type: text/html` rather than JSON. Tests assert on `response.text()` instead of `response.json()`.
3. **`GET /rest/user/whoami` behavior**: Calling `/rest/user/whoami` with only an `Authorization: Bearer <token>` header returned `200` with `{"user":{}}`, as the endpoint relies on session cookies rather than the Bearer header. Basket endpoints accept `Authorization: Bearer <token>` directly.
4. **Missing product reviews**: `GET /rest/products/999999/reviews` returns `200` with `{ status: "success", data: [] }` rather than `404`.

---

## Test Independence & Safety Notes

- Each authenticated or mutating test (`auth.spec.ts`, `basket.spec.ts`) creates a unique timestamp + random-suffixed customer account via `POST /api/Users`, avoiding shared user credentials or cross-test interference.
- Basket tests clean up any created `BasketItem` records via `DELETE /api/BasketItems/:id`.
- No destructive operations or security exploits are performed against shared catalog or user data.
