# Smart Bulk

A community-based bulk purchasing platform. Residents join a buying pool with their
six-digit PIN, pool an order with neighbours, and receive one consolidated delivery.
An admin console runs communities, residents, catalogue, suppliers, campaigns,
quotations, orders and deliveries.

> **Project status:** the API and admin console are fully API-backed. The resident
> commerce screens are still being wired to the API. See
> [docs/STATUS.md](docs/STATUS.md) for the live capability matrix and roadmap.

## Stack

| Layer | Technology |
|---|---|
| Resident app | Expo SDK 58, React Native 0.88, React 19, Expo Router, React Native Web |
| Admin console | React 19, React Router 7, Vite 8 |
| API | Node.js, Express 4, Zod validation, Helmet, JWT (`jsonwebtoken`), bcryptjs |
| Data | PostgreSQL 19 (embedded via `embedded-postgres`), Prisma 6 |
| Auth | JWT Bearer tokens, 7-day expiry, role-based (`ADMIN` / `RESIDENT`) |

## Repository layout

```
smart-bulk/
├─ server/                 Express API + Prisma schema/seed
│  ├─ prisma/schema.prisma 13 models
│  ├─ prisma/seed.js       demo communities, users, products, campaigns
│  └─ src/
│     ├─ app.js            middleware + router mounting
│     ├─ config.js         env parsing, CORS origins, JWT config
│     ├─ middleware/       auth (JWT), validation (zod), errors
│     └─ routes/           auth, catalog, cart, orders, campaigns, communities, admin
├─ admin/                  React + Vite operations console
│  └─ src/pages/           Dashboard, Communities, Residents, Products,
│                          Campaigns, Suppliers, Orders, Deliveries
├─ resident/               Expo app (web at :8081)
│  └─ src/
│     ├─ app/              index, cart, login, register
│     ├─ components/       header, hero, product card, service card, footer
│     └─ lib/              api client, auth, cart, sample catalogue
├─ scripts/db.mjs          starts/stops embedded PostgreSQL
└─ docs/                   architecture and status documentation
```

## Quick start

Prerequisites: Node.js 20+ and npm. The database is embedded, so no separate
PostgreSQL install is required.

```bash
# 1. Database (port 5432)
node scripts/db.mjs start

# 2. API (port 4000)
cd server
npm install
cp .env.example .env        # then set a real JWT_SECRET
npm start

# 3. Admin console (port 5173)
cd ../admin
npm install
npm run dev

# 4. Resident app (port 8081)
cd ../resident
npm install
npx expo start --web --port 8081
```

`npm run dev` in `server/` uses `node --watch`. Prefer `npm start` unless you are
actively editing the API, because duplicate watchers can hit `EADDRINUSE`.

## Ports

| Service | URL |
|---|---|
| PostgreSQL | `localhost:5432` |
| API | `http://localhost:4000/api` |
| Health check | `http://localhost:4000/api/health` |
| Admin console | `http://localhost:5173` |
| Resident app | `http://localhost:8081` |

## Demo accounts

| Role | Login | Password | Community |
|---|---|---|---|
| Admin | `admin@communitybuy.in` | `Admin@12345` | — |
| Resident | `priya` / `priya@example.com` | `Resident@123` | Green Meadows (PIN 600001) |
| Resident | `rahul` | `Resident@123` | Green Meadows (PIN 600001) |
| Resident | `meena` | `Resident@123` | Green Meadows (PIN 600001) |
| Resident | `arjun` | `Resident@123` | Lakeview Residency (PIN 600042) |
| Resident | `divya` | `Resident@123` | Lakeview Residency (PIN 600042) |

The admin login screen has a **Fill credentials** button; the resident login has
**Fill demo**.

## Environment variables (`server/.env`)

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | Prisma connection string | `postgresql://postgres:postgres@localhost:5432/smartbulk` |
| `JWT_SECRET` | Signing key (required, no fallback) | — |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `PORT` | API port | `4000` |
| `CORS_ORIGIN` | Comma-separated allowed origins | empty (localhost allowed in dev) |

Resident app overrides: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_ADMIN_URL`.
Admin console override: `VITE_API_URL` (defaults to same-origin + Vite proxy).

## Database

Schema changes currently use Prisma `db push`; there is no migrations directory yet.

```bash
cd server
npm run db:push     # apply schema
npm run db:seed     # seed demo data
npm run db:reset    # force reset + reseed
npm run db:studio   # Prisma Studio
```

## Testing

```bash
cd server
npm test            # creates/reseeds smartbulk_test, then runs the API suite
npm run test:api    # rerun the suite without reseeding
```

The suite uses a separate `smartbulk_test` database, so demo data and orders are
never touched. It covers auth, catalogue filters, cart, checkout/payment, order
cancel/COD, campaigns, addresses and service enquiries.

CI (`.github/workflows/ci.yml`) runs the API tests, the admin production build
and the resident TypeScript check on every push and pull request.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — containers, request flows, data model, API surface
- [docs/STATUS.md](docs/STATUS.md) — capability matrix, backlog, phases, verification log
