# System Architecture — Smart Bulk

Last updated: 2026-12-11

## 1. Purpose

Smart Bulk turns a six-digit PIN into a buying group. Residents of the same
community (same PIN) pool orders, suppliers quote on the pooled quantity, and one
delivery reaches the community gate. An admin console operates the marketplace.

## 2. Containers

```mermaid
flowchart LR
  subgraph Client["Clients"]
    RES["Resident app<br/>Expo / React Native Web<br/>localhost:8081"]
    ADM["Admin console<br/>React + Vite<br/>localhost:5173"]
  end

  subgraph API["API process :4000"]
    MW["Middleware<br/>helmet · CORS · JSON limit<br/>JWT auth · zod validation · error handler"]
    RT["Routers<br/>auth · communities · catalog<br/>cart · orders · campaigns · admin"]
  end

  DB[("PostgreSQL 19<br/>embedded · localhost:5432<br/>database: smartbulk")]
  ORM["Prisma Client 6"]

  RES -- "JSON + Bearer JWT<br/>http://localhost:4000/api" --> MW
  ADM -- "same-origin /api<br/>Vite proxy to :4000" --> MW
  MW --> RT
  RT --> ORM
  ORM --> DB
```

| Container | Responsibility | Port | Source |
|---|---|---|---|
| Resident app | Browse, cart, checkout, pools, account | 8081 (web) | `resident/` |
| Admin console | Operations and analytics | 5173 | `admin/` |
| API | Business logic, validation, auth | 4000 | `server/src` |
| PostgreSQL | Persistence | 5432 | `.pgdata/` via `scripts/db.mjs` |

### Why two frontends

The admin console is a classic SPA (React Router, Vite proxy to the API). The
resident app is Expo so the same code can ship to web, iOS and Android. On web it
calls the API directly using `EXPO_PUBLIC_API_URL` (default `http://localhost:4000`).

## 3. Backend structure

```
server/src/
├─ app.js              express app: helmet, CORS, JSON, decimal serializer, routers
├─ index.js            listen + graceful shutdown (SIGINT/SIGTERM)
├─ config.js           env parsing; throws if JWT_SECRET is missing
├─ lib/
│  ├─ prisma.js        PrismaClient singleton
│  ├─ cart.js          loadCart(userId) with product + category
│  ├─ http.js          AppError, asyncHandler
│  └─ json.js          Decimal → number, Date → ISO serialization
├─ middleware/
│  ├─ auth.js          signToken, requireAuth (JWT → DB user), requireAdmin
│  ├─ validate.js      zod body/query/params validation
│  └─ error.js         notFound + centralized error handler
└─ routes/
   ├─ auth.js          register, login, me, profile, community sync
   ├─ communities.js   PIN lookup
   ├─ catalog.js       categories, products, product detail
   ├─ cart.js          server cart CRUD
   ├─ orders.js        checkout, list, detail, pay, cancel
   ├─ campaigns.js     list, detail, demand, join, leave
   └─ admin.js         analytics + full operations CRUD
```

### Middleware order

1. `helmet()` — security headers.
2. `cors()` — allowlist from `CORS_ORIGIN`; in non-production also any `localhost`/`127.0.0.1` origin.
3. `express.json({ limit: "200kb" })`.
4. JSON serializer — Prisma `Decimal` → number, `Date` → ISO.
5. `/api/health`.
6. Routers.
7. `notFound`, then `errorHandler`.

### Auth model

- `POST /api/auth/register` creates a `RESIDENT`, hashes the password with bcrypt
  (cost 10), and **upserts a community by PIN** — an unknown PIN creates
  `Community <PIN>`, so the community persists for later residents.
- `POST /api/auth/login` accepts `identifier` (username or email) plus password.
- `requireAuth` verifies the JWT, reloads the user from the database on every
  request, and attaches `req.user` including `community`.
- `requireAdmin` gates `/api/admin/*`.
- Tokens are HS256, expire in `JWT_EXPIRES_IN` (default `7d`), and are stored in
  `localStorage` by both frontends.

## 4. Key request flows

### 4.1 Registration and community assignment

```mermaid
sequenceDiagram
  participant R as Resident app
  participant A as API
  participant D as PostgreSQL
  R->>A: POST /api/auth/register (name, username, email, phone, PIN, password)
  A->>D: findFirst user by email/username/phone
  alt duplicate
    A-->>R: 409 with the specific conflict
  else new user
    A->>D: upsert Community by pinCode
    A->>D: create User (bcrypt hash, communityId)
    A-->>R: 201 { token, user }
  end
```

### 4.2 Checkout and simulated payment

```mermaid
sequenceDiagram
  participant R as Resident app
  participant A as API
  participant D as PostgreSQL
  R->>A: GET /api/cart
  R->>A: POST /api/orders { deliveryAddress?, notes? }
  A->>D: load cart, validate products active
  A->>D: transaction: create Order + OrderItems + Delivery, clear cart
  A-->>R: 201 { order } (paymentStatus UNPAID)
  R->>A: POST /api/orders/:id/pay { method }
  Note over A: SIMULATED_UPI / SIMULATED_CARD → Payment row, PAID<br/>CASH_ON_DELIVERY → paymentMethod set, stays UNPAID
  A-->>R: 200 { order }
```

Cancellation (`POST /api/orders/:id/cancel`) refunds a paid order, marks the
delivery `FAILED`, and blocks cancellation once out for delivery or delivered.

### 4.3 Joining a bulk campaign

```mermaid
sequenceDiagram
  participant R as Resident app
  participant A as API
  participant D as PostgreSQL
  R->>A: GET /api/campaigns
  R->>A: POST /api/campaigns/:id/join { quantity }
  A->>D: load campaign + community
  alt admin, no community, or different community
    A-->>R: 403
  else open and same community
    A->>D: upsert CampaignParticipant
    A->>D: refresh quorum / status
    A-->>R: campaign with progress, isJoined, joinedQuantity
  end
```

## 5. Data model

13 Prisma models. Key relationships and enums below.

```mermaid
erDiagram
  COMMUNITY ||--o{ USER : "residents"
  COMMUNITY ||--o{ CAMPAIGN : "hosts"
  COMMUNITY ||--o{ ORDER : "delivers to"
  USER ||--o{ CARTITEM : "owns"
  USER ||--o{ ORDER : "places"
  USER ||--o{ CAMPAIGNPARTICIPANT : "joins"
  USER ||--o{ CAMPAIGN : "creates"
  CATEGORY ||--o{ PRODUCT : "groups"
  PRODUCT ||--o{ CARTITEM : "added as"
  PRODUCT ||--o{ ORDERITEM : "ordered as"
  PRODUCT ||--o{ CAMPAIGN : "pooled in"
  ORDER ||--o{ ORDERITEM : "contains"
  ORDER ||--o| PAYMENT : "settled by"
  ORDER ||--o| DELIVERY : "shipped by"
  SUPPLIER ||--o{ QUOTATION : "quotes"
  CAMPAIGN ||--o{ CAMPAIGNPARTICIPANT : "has"
  CAMPAIGN ||--o{ QUOTATION : "receives"
  CAMPAIGN ||--o{ ORDER : "converts to"

  COMMUNITY {
    string id
    string name
    string pinCode
    string area
    string city
    string state
  }
  USER {
    string id
    string name
    string username
    string email
    string phone
    string pinCode
    string passwordHash
    enum role
    string address
    string communityId
  }
  CATEGORY {
    string id
    string name
    string slug
    string icon
  }
  PRODUCT {
    string id
    string name
    string brand
    string unit
    decimal price
    decimal mrp
    string imageEmoji
    boolean active
    string categoryId
  }
  CARTITEM {
    string id
    string userId
    string productId
    int quantity
  }
  ORDER {
    string id
    string code
    string userId
    string communityId
    enum type
    enum status
    enum paymentStatus
    enum paymentMethod
    decimal totalAmount
    string deliveryAddress
    string campaignId
  }
  ORDERITEM {
    string id
    string orderId
    string productId
    string name
    string unit
    decimal unitPrice
    int quantity
    decimal lineTotal
  }
  PAYMENT {
    string id
    string orderId
    decimal amount
    enum method
    enum status
    string reference
  }
  DELIVERY {
    string id
    string orderId
    enum status
    string trackingNote
  }
  SUPPLIER {
    string id
    string name
    string city
    string email
    boolean active
  }
  CAMPAIGN {
    string id
    string code
    string title
    string productId
    string communityId
    int targetQuantity
    decimal unitPrice
    enum status
    datetime deadline
  }
  CAMPAIGNPARTICIPANT {
    string id
    string campaignId
    string userId
    int quantity
  }
  QUOTATION {
    string id
    string campaignId
    string supplierId
    decimal unitPrice
    int leadTimeDays
    enum status
  }
```

Constraints worth remembering: `Community.pinCode`, `User.username`, `User.email`,
`User.phone`, `Order.code`, `Payment.reference` and `Campaign.code` are unique;
`CartItem` is unique on `(userId, productId)`; `CampaignParticipant` is unique on
`(campaignId, userId)`.

## 6. API surface

56 endpoints. All paths are prefixed with `/api`.

### Public

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | liveness |
| POST | `/auth/register` | creates resident + community by PIN |
| POST | `/auth/login` | username or email |
| GET | `/communities/lookup?pinCode=` | resolve PIN → community |
| GET | `/categories` | categories + active product counts |
| GET | `/products` | `search`, `category`, `page`, `pageSize` |
| GET | `/products/:id` | product detail |
| GET | `/campaigns` | open campaigns |
| GET | `/campaigns/:id` | campaign detail/progress |

### Authenticated resident

| Method | Path | Notes |
|---|---|---|
| GET | `/auth/me` | current user + community |
| PATCH | `/auth/me` | name, phone, address |
| PATCH | `/auth/me/community` | move to community by PIN |
| GET | `/cart` | server cart |
| POST | `/cart` | add/increment product |
| PATCH | `/cart/:itemId` | set quantity |
| DELETE | `/cart/:itemId` | remove line |
| DELETE | `/cart` | clear cart |
| POST | `/orders` | checkout from server cart |
| GET | `/orders` | own orders |
| GET | `/orders/:id` | own order detail |
| POST | `/orders/:id/pay` | `SIMULATED_UPI`, `SIMULATED_CARD`, `CASH_ON_DELIVERY` |
| POST | `/orders/:id/cancel` | refund + fail delivery |
| GET | `/campaigns/:id/demand` | pooled demand |
| POST | `/campaigns/:id/join` | join with quantity |
| DELETE | `/campaigns/:id/join` | leave campaign |

### Admin (`requireAdmin`)

| Area | Endpoints |
|---|---|
| Analytics | `GET /admin/analytics` |
| Communities | `GET/POST /admin/communities`, `PATCH/DELETE /admin/communities/:id` |
| Residents | `GET /admin/residents`, `PATCH /admin/residents/:id` |
| Categories | `GET/POST /admin/categories`, `PATCH/DELETE /admin/categories/:id` |
| Products | `GET/POST /admin/products`, `PATCH/DELETE /admin/products/:id` |
| Suppliers | `GET/POST /admin/suppliers`, `PATCH/DELETE /admin/suppliers/:id` |
| Campaigns | `GET /admin/campaigns`, `GET/PATCH/DELETE /admin/campaigns/:id`, `POST /admin/campaigns` |
| Quotations | `GET/POST /admin/campaigns/:id/quotations`, `DELETE /admin/quotations/:id`, `POST /admin/quotations/:id/select` |
| Orders | `GET /admin/orders`, `PATCH /admin/orders/:id` |
| Deliveries | `GET /admin/deliveries`, `PATCH /admin/deliveries/:id` |

## 7. Frontend structure

### Admin console

`App.jsx` defines `/login` plus an authenticated layout with `/`, `/communities`,
`/residents`, `/products`, `/campaigns`, `/campaigns/:id`, `/suppliers`, `/orders`,
`/deliveries`. Every page calls the API through `src/api.js`, which stores the
admin JWT under `smartbulk.admin.token` and broadcasts
`smartbulk:unauthorized` on 401 so the shell can redirect to login.

### Resident app

Expo Router with four screens today: `index` (home), `cart`, `login`, `register`,
wrapped in `AuthProvider` and `CartProvider`. `lib/api.ts` is a typed fetch client;
`lib/auth.tsx` persists `{ token, user }` in `localStorage`; `lib/cart.tsx` is a
**client-only** cart persisted under `smartbulk.cart.v1`.

> Current gap: `index.tsx`, `cart.tsx` and the product/service cards render sample
> data and do not call the catalogue, cart, order or campaign APIs. The backend for
> those flows already exists. This is tracked in [STATUS.md](STATUS.md).

## 8. Security posture

Implemented:

- `helmet` security headers, `x-powered-by` disabled.
- CORS allowlist; permissive localhost only outside production.
- bcrypt password hashing; generic login failure message.
- JWT signature + expiry verification; user reloaded from DB each request.
- Role gate on the whole admin router.
- Zod validation on bodies, queries and params.
- Parameterized queries via Prisma; JSON body capped at 200 kB.
- Centralized error handler; `JWT_SECRET` has no fallback.

Known gaps (tracked):

- No login rate limiting or account lockout.
- JWTs are long-lived and cannot be revoked before expiry.
- Tokens are kept in `localStorage`, so XSS would expose them.
- No password reset, email verification or OTP.
- No audit log for admin mutations.
- PIN alone is enough to join a community (no invite/approval).
- No payment gateway; payments are simulated and marked in the database.

## 9. Runtime and operations

| Concern | Current approach |
|---|---|
| Local database | `node scripts/db.mjs start` (embedded PostgreSQL, persistent `.pgdata/`) |
| Schema | `npm run db:push` (no migrations directory yet) |
| Seed | `npm run db:seed` (idempotent rebuild) |
| API start | `npm start` in `server/` |
| Admin dev | `npm run dev` in `admin/` |
| Resident dev | `npx expo start --web --port 8081` in `resident/` |
| Logs | `%TEMP%\smartbulk-*.log` when started detached on Windows |
| CI/CD | none |

Recommended next operational steps: create a Prisma baseline migration, add a root
`.gitignore` (done), add a one-command start script, and back up `.pgdata/`.

## 10. Extension points

| New feature | Where it belongs |
|---|---|
| Product images | add `imageUrl` to `Product`; render with `expo-image`; add field to admin product form |
| Address book | new `Address` model + `/api/addresses` router; selector in checkout |
| Real payments | new payments router; keep `POST /orders/:id/pay` for simulated/COD |
| Services directory | new `ServiceProvider` + `ServiceEnquiry` models and router |
| Map/location | `expo-location` on the client; reverse-geocode to PIN/address |
| Notifications | new table + a delivery worker; no queue exists yet |
| Tests | `server/tests/` (the `npm test` script already points there but the folder does not exist) |
