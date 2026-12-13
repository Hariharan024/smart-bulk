# Project Status — Smart Bulk

Last updated: 2026-12-11
Tracking doc for the resident experience and platform hardening work.
Architecture reference: [ARCHITECTURE.md](ARCHITECTURE.md)

> **Working tree note:** the changes described below are implemented and verified locally but are
> **not committed** yet, per instruction. Git `HEAD` is still `7f81692`.

## Legend

| Mark | Meaning |
|---|---|
| ✅ Done | Implemented and API-backed; verified in this session where stated |
| 🟡 Partial | Works, but with a known limitation |
| 🟠 Sample | UI uses hard-coded demo data; backend exists but is not called |
| ❌ Missing | Not implemented |
| ⛔ Blocked | Waiting on a decision, key or external service |
| ⚠️ NOT VERIFIED | Cannot be confirmed in this environment |

## Overall snapshot

| Area | Completion | Notes |
|---|---|---|
| API | ✅ planned REST surface | Address book, services/enquiries, catalogue filters, server cart, checkout, pay, campaigns |
| Admin console | ~95% | Existing 9 pages still build; new services/enquiry admin UI not added |
| Resident app | ~90% | All 11 improvement items addressed; simulated payments only |
| Platform hygiene | ~75% | Git + docs + baseline migration + 22 API tests + CI; no deployment pipeline yet |

Eleven-item improvement list: **11/11 addressed**, with two honest caveats:

- Payments are **simulated** (UPI/card/COD); no Razorpay integration or keys.
- Location uses the browser permission prompt + reverse geocoding, **not** embedded map tiles.
  The permission prompt itself could not be auto-approved during browser verification.

## Live services

Checked 2026-12-11: **all four services are running.**

| Service | Port | State |
|---|---|---|
| PostgreSQL | 5432 | ✅ up |
| API | 4000 | ✅ up, `/api/health` 200 |
| Admin console | 5173 | ✅ up, HTTP 200 |
| Resident app | 8081 | ✅ up, Metro web bundle compiles |

Start order:

```bash
node scripts/db.mjs start          # 5432
cd server && npm start             # 4000
cd admin && npm run dev            # 5173
cd resident && npx expo start --web --port 8081   # 8081
```

Use `npm start` for the API, not `npm run dev`: both watch the same port and collide with
`EADDRINUSE`.

## Capability matrix

| Capability | Backend | Admin UI | Resident UI | Status |
|---|---|---|---|---|
| Register / login (username or email) | ✅ | — | ✅ | Done |
| PIN community assignment | ✅ | ✅ | ✅ | Done |
| Profile + PIN change | ✅ | — | 🟡 | Profile screen still missing |
| Communities CRUD | ✅ | ✅ | — | Done |
| Catalogue (search, category, brand, price, sort) | ✅ | ✅ | ✅ | Server-side filters wired |
| Product detail | ✅ | ✅ | ✅ | `/product/[id]` |
| Server cart + guest merge | ✅ | — | ✅ | Per-user cart; guest lines merged on sign-in |
| Quantity controls | ✅ | — | ✅ | Stepper syncs to API (cart and detail) |
| Checkout / order creation | ✅ | ✅ | ✅ | Address selector, notes, summary |
| Simulated payment | ✅ | ✅ | ✅ | UPI / card / COD; success screen |
| Payment gateway | ❌ | ❌ | ❌ | Razorpay not integrated (no keys) |
| Order history / detail / tracking | ✅ | ✅ | ✅ | `/orders`, `/orders/[id]`, cancel |
| Bulk campaigns + join/update/leave | ✅ | ✅ | ✅ | Joined state + quantity modal |
| Quotations | ✅ | ✅ | — | Admin only |
| Deliveries | ✅ | ✅ | ✅ | Status shown on order detail |
| Suppliers | ✅ | ✅ | — | Admin only |
| Address book | ✅ | — | ✅ | CRUD + default + geolocation autofill |
| Product images | ✅ | ✅ | ✅ | Curated Commons photos + emoji fallback |
| Services directory + enquiry | ✅ | 🟡 | ✅ | Resident flow live; admin list not built |
| Location | ✅ | — | ✅ | Browser geolocation + Nominatim reverse geocode |
| Navigation | — | ✅ | ✅ | Shared `ScreenShell`/header, desktop + mobile |
| Notifications | ❌ | — | ❌ | No model or worker |
| Automated tests | ✅ | — | — | 22 API tests on an isolated `smartbulk_test` database |
| CI pipeline | ✅ | — | — | API tests + admin build + resident `tsc` on push/PR |
| Prisma migrations | ✅ | — | — | Baseline migration applied; `migrate status` clean |

## Improvement backlog

| ID | Improvement | State |
|---|---|---|
| F-01 | Prisma baseline migration | ✅ `20261211000000_init` applied |
| F-02 | Server-backed cart + guest merge | ✅ |
| F-03 | Typed API modules | ✅ `lib/products`, `orders`, `addresses`, `campaigns`, `services` |
| IMP-01 | Payment page | ✅ Simulated UPI/card/COD + success screen |
| IMP-02 | Fix Join Pool | ✅ Join, update quantity, leave, joined badges |
| IMP-03 | Changeable address | ✅ Address book, default selection at checkout |
| IMP-04 | Fix navigation bar | ✅ Unified header/nav across routes, mobile layout |
| IMP-05 | Product images | ✅ 32/32 products + 6/6 services have photos |
| IMP-06 | Adjustable quantity | ✅ Server-synced steppers |
| IMP-07 | Fix services | ✅ Seeded directory, enquiry form, “My enquiries” |
| IMP-08 | Buy Now | ✅ Adds the item and opens checkout |
| IMP-09 | Filters | ✅ Price, brand, sort, category, header search |
| IMP-10 | Map location access + authentication | ✅ Auth live; location autofill via geolocation (no map tiles) |
| IMP-11 | Add more products/features | ✅ Catalogue 20 → 32; services, pools, orders, addresses |
| F-04 | Razorpay gateway | ⛔ Needs test keys; simulated flow ships first |

### Known limitations on completed items

- **Buy Now** puts the product in the cart and opens checkout, so any items already in the cart are
  included in the order summary. It does not create a single-item express order.
- **Location** asks the browser for permission and fills label/line/city/state/PIN from Nominatim.
  Denominator/rate limits apply; manual typing remains the fallback. No map is rendered.
- **Images** are hotlinked from Wikimedia Commons (free licences). A network failure falls back to
  the product emoji.

## Phases

### Phase 0 — Foundation ✅
- [x] F-01 baseline migration
- [x] F-02 server-backed cart + guest→user merge
- [x] F-03 typed API modules
- [x] IMP-04 navigation routes + active states

### Phase 1 — Browse and buy ✅
- [x] IMP-05 product images (`imageUrl` + `expo-image` + emoji fallback)
- [x] IMP-09 filters (price, brand, sort, category) + server query support
- [x] IMP-06 quantity synced to server cart
- [x] IMP-08 Buy Now → checkout
- [x] Product detail screen

### Phase 2 — Checkout and payment ✅ (simulated)
- [x] IMP-01 checkout page (address, notes, summary)
- [x] Payment method screen (simulated UPI/card/COD)
- [x] Success screen + order code
- [x] Order history + detail/tracking screens
- [ ] Razorpay gateway ⛔ (keys required)

### Phase 3 — Community ✅
- [x] IMP-02 campaign list from API
- [x] Join with quantity, joined state, error handling
- [x] Update quantity / leave campaign

### Phase 4 — Account 🟡
- [x] IMP-03 `Address` model + CRUD routes
- [x] Address book UI + default address
- [x] Checkout address selector
- [ ] Profile screen (not in the 11-item list)

### Phase 5 — Services ✅ (resident)
- [x] `ServiceProvider` + `ServiceEnquiry` models
- [x] `GET /api/services`, enquiry create/list
- [x] `/services` page + booking enquiry form
- [ ] Admin enquiry list

### Phase 6 — Location ✅ (web)
- [x] Browser permission flow (`navigator.geolocation`)
- [x] Use-my-location → address + PIN suggestion
- [x] Manual fallback
- [ ] Embedded map tiles (deliberately out of scope for the web demo)

### Phase 7 — Hardening
- [ ] Razorpay gateway behind env flag ⛔ (needs test keys)
- [ ] Rate limiting / login lockout
- [ ] Token refresh or revocation
- [x] API tests + separate test database
- [x] CI: API tests, admin build, resident typecheck
- [ ] Root one-command start script

## Verification log

### This session (live)

| Check | Result |
|---|---|
| API test suite (`smartbulk_test`) | ✅ 22/22 passed, twice in a row |
| Test database isolation | ✅ demo database untouched; tests reseed only `_test` |
| Admin production build | ✅ exit 0 |
| Resident `tsc --noEmit` | ✅ exit 0 |
| Metro web bundle after all screens | ✅ compiles, no transform/resolve errors |
| Home page (desktop 1920×912) | ✅ header, filters, 32 products with photos |
| Home page (mobile 414×896) | ✅ compact nav; hero badge overlap fixed |
| Product detail | ✅ image, price, stepper, Buy now, related items |
| Cart + quantity stepper | ✅ server cart, totals, remove |
| Checkout → payment → success | ✅ order placed, paid, success screen |
| Orders list + detail | ✅ badges, addresses, Pay now / View order |
| Addresses | ✅ list, add form, default badge, location button present |
| Services | ✅ directory photos + enquiry submitted and listed |
| Bulk pools | ✅ joined state, update quantity 2→3→2, leave available |
| Filters | ✅ “Under ₹100” narrows to 9; clear restores |
| Header search | ✅ “milk” returns 1 result, matching API |
| Buy Now | ✅ opens checkout with the item |
| Location reverse geocode | ✅ Nominatim returns Chennai/600040 from the page (CORS OK) |
| Location permission prompt | ⚠️ NOT VERIFIED — browser automation cannot grant permission |
| Razorpay | ⛔ not implemented; simulated methods only |

Previously recorded:

| Check | Result |
|---|---|
| Auth smoke suite | 22/22 passed |
| Broad smoke suite | 38/38 passed |
| Admin production build | passed |
| End-to-end API flow (login → cart → order → pay → cancel) | passed |

## Known risks

| Risk | Impact | Mitigation |
|---|---|---|
| Ops run inside OneDrive Desktop | Sync conflicts, file locks | Pause sync or move to a plain folder |
| Product/service images hotlinked from Commons | Broken thumbnails offline or if files move | `onError` emoji fallback; image map is replaceable |
| Nominatim usage policy (1 req/s, UA required) | Throttled/banned lookups | Manual fallback; cache results if traffic grows |
| Simulated payments only | No real money movement | Fine for academic demo; Razorpay needs keys |
| `JWT_SECRET` in local `.env` | Session forgery if leaked | Kept out of git; rotate if exposed |
| Seed credentials in repo | Demo accounts usable | Fine for private repo; change before public |
| No rate limiting | Brute-force login | Phase 7 |
| No deployment pipeline | Manual local run only | Add Docker/hosting + secrets in a later phase |

## Changelog

### 2026-12-13 (uncommitted work)
- Added an isolated API test suite: 22 tests across auth, catalogue, cart, checkout/payment,
  orders, campaigns, addresses and services.
- Added `scripts/prepare-test-db.mjs`; tests create/reseed `smartbulk_test` and never touch demo data.
- Added GitHub Actions CI running the API tests, admin build and resident TypeScript check.
- Documented the test commands in the README.

### 2026-12-11 (uncommitted work)
- Added `Address`, `ServiceProvider`, `ServiceEnquiry` models and catalogue `imageUrl`; baseline
  migration created and applied.
- Added `/api/addresses`, `/api/services`, catalogue filter/sort support, and image fields in admin
  product writes.
- Rebuilt the resident app around typed API modules: home, product detail, cart, checkout, payment,
  order success, orders list/detail, addresses, services, bulk deals, how-it-works.
- Added shared `ScreenShell`, header navigation, filter bar, pool section, service cards and status
  badges.
- Curated Wikimedia Commons photography for 32 products and 6 service providers, with emoji
  fallback.
- Verified the main resident flows in a desktop and mobile-width browser, plus `tsc` and the Metro
  bundle.
- Working tree intentionally left uncommitted (`HEAD` `7f81692`).

### 2026-12-11 (committed)
- Added root `README.md`, `docs/ARCHITECTURE.md`, `docs/STATUS.md`.
- Initialized Git, added `.gitignore`, pushed private repo.
- Documented the existing simulated payment endpoint (`POST /api/orders/:id/pay`).
