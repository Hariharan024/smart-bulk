# Project Status — Smart Bulk

Last updated: 2026-12-11
Tracking doc for the resident experience and platform hardening work.
Architecture reference: [ARCHITECTURE.md](ARCHITECTURE.md)

## Legend

| Mark | Meaning |
|---|---|
| ✅ Done | Implemented and API-backed |
| 🟡 Partial | Exists but incomplete (e.g. local-only or missing options) |
| 🟠 Sample | UI uses hard-coded demo data; backend exists but is not called |
| ❌ Missing | Not implemented |
| ⛔ Blocked | Waiting on a decision, key or external service |

## Overall snapshot

| Area | Completion | Notes |
|---|---|---|
| API | ~100% of planned REST surface | 56 endpoints; checkout, simulated pay and campaign join already exist |
| Admin console | ~95% | All 9 pages API-backed; campaign/order/delivery actions need a run-through |
| Resident app | ~35% | Auth is real; catalogue, cart, checkout, pools and services are sample/stub |
| Platform hygiene | ~40% | Git + `.gitignore` done; no migrations, tests or CI yet |

Rough overall for the 11-item improvement list: **~25% done, ~75% remaining.**

## Live services

Checked 2026-12-11 after restart: **all four services are running.**

| Service | Port | State |
|---|---|---|
| PostgreSQL | 5432 | ✅ up |
| API | 4000 | ✅ up, `/api/health` 200 |
| Admin console | 5173 | ✅ up, HTTP 200 |
| Resident app | 8081 | ✅ up, HTTP 200 |

Start order:

```bash
node scripts/db.mjs start          # 5432
cd server && npm start             # 4000
cd admin && npm run dev            # 5173
cd resident && npx expo start --web --port 8081   # 8081
```

## Capability matrix

| Capability | Backend | Admin UI | Resident UI | Status |
|---|---|---|---|---|
| Register / login (username or email) | ✅ | — | ✅ | Done |
| PIN community assignment | ✅ | ✅ | ✅ | Done |
| Profile + PIN change | ✅ | — | 🟡 | Profile UI missing |
| Communities CRUD | ✅ | ✅ | — | Done |
| Catalogue (search + category) | ✅ | ✅ | 🟠 | Resident reads sample data |
| Product detail | ✅ | ✅ | ❌ | No screen |
| Server cart | ✅ | — | 🟠 | Local `localStorage` cart |
| Quantity controls | ✅ | — | 🟡 | Works locally, no API sync |
| Checkout / order creation | ✅ | ✅ | ❌ | Button is a toast |
| Simulated payment | ✅ | ✅ | ❌ | `POST /orders/:id/pay` exists |
| Payment gateway | ❌ | ❌ | ❌ | Not integrated |
| Order history / tracking | ✅ | ✅ | ❌ | No screens |
| Bulk campaigns + join | ✅ | ✅ | 🟠 | Join button is a toast |
| Quotations | ✅ | ✅ | — | Admin only |
| Deliveries | ✅ | ✅ | ❌ | No resident tracking |
| Suppliers | ✅ | ✅ | — | Admin only |
| Address book | ❌ | — | ❌ | Single `User.address` string |
| Product images | ❌ | ❌ | ❌ | `imageEmoji` only |
| Filters (price/brand/sort) | 🟡 | — | 🟡 | Search + category only |
| Navigation | — | ✅ | 🟡 | Home anchors; inconsistent headers |
| Services directory | ❌ | ❌ | 🟠 | Static card list |
| Map / location | ❌ | — | ❌ | No dependency installed |
| Notifications | ❌ | — | ❌ | No model or worker |
| Automated tests | ❌ | — | — | `npm test` points at a missing folder |
| Prisma migrations | ❌ | — | — | `db push` only |

## Improvement backlog

Estimates are dev-days for one developer. Order is the recommended build order.

| ID | Improvement | Current state | Phase | Est. |
|---|---|---|---|---|
| F-01 | Prisma baseline migration | No `migrations/` dir; schema applied with `db push` | 0 | 0.5 |
| F-02 | Server-backed cart in resident app | `lib/cart.tsx` is local only | 0 | 1 |
| F-03 | Unified API modules (products, orders, addresses, campaigns, services) | Only auth uses `apiRequest` | 0 | 1 |
| IMP-04 | Fix navigation bar | Section anchors on home; `PageHeader` elsewhere has no nav | 0 | 1.5 |
| IMP-05 | Product images | Emoji tiles only; no `imageUrl` field | 1 | 2 |
| IMP-09 | Product filters | Search + category only, client-side | 1 | 1.5–2 |
| IMP-06 | Adjustable quantity | Local stepper works; not synced to server | 1 | 0.5–1 |
| IMP-08 | Buy Now | No Buy Now control | 1 | 0.5 |
| IMP-01 | Payment page | Simulated pay API exists; no UI | 2 | 2–3 |
| IMP-02 | Join Pool | Join API exists; UI shows a toast | 3 | 1–1.5 |
| IMP-03 | Changeable addresses | Single address string; no address book | 4 | 3–4 |
| IMP-07 | Services directory + enquiry | Static cards; no models/router | 5 | 3 |
| IMP-10 | Location permission + address autofill | Not installed | 6 | 2 |
| IMP-11 | More products / features | Backlog | 7 | ongoing |
| F-04 | Payment gateway (Razorpay) | Not integrated; keys not provided | 7 | 2.5 ⛔ |

## Phases

### Phase 0 — Foundation
- [ ] F-01 baseline migration
- [ ] F-02 server-backed cart + guest→user merge
- [ ] F-03 typed API modules
- [ ] IMP-04 navigation routes + active states

### Phase 1 — Browse and buy
- [ ] IMP-05 product images (`imageUrl` + `expo-image` + emoji fallback)
- [ ] IMP-09 filters (price, brand, sort, category) + server query support
- [ ] IMP-06 quantity synced to server cart
- [ ] IMP-08 Buy Now → checkout
- [ ] Product detail screen

### Phase 2 — Checkout and payment
- [ ] IMP-01 checkout page (address, notes, summary)
- [ ] Payment method screen (simulated UPI/card/COD)
- [ ] Success screen + order code
- [ ] Order history + detail/tracking screens

### Phase 3 — Community
- [ ] IMP-02 campaign list from API
- [ ] Join with quantity, joined state, error handling
- [ ] Leave campaign

### Phase 4 — Account
- [ ] IMP-03 `Address` model + CRUD routes
- [ ] Address book UI + default address
- [ ] Checkout address selector
- [ ] Profile screen

### Phase 5 — Services
- [ ] `ServiceProvider` + `ServiceEnquiry` models
- [ ] `GET /api/services`, enquiry create/list
- [ ] `/services` page + booking enquiry form
- [ ] Admin enquiry list

### Phase 6 — Location
- [ ] `expo-location` permission flow
- [ ] Use-my-location → address + PIN suggestion
- [ ] Manual fallback

### Phase 7 — Hardening
- [ ] Razorpay gateway behind env flag ⛔ (needs test keys)
- [ ] Rate limiting / login lockout
- [ ] Token refresh or revocation
- [ ] API tests + separate test database
- [ ] Root one-command start script

## Verification log

| Date | Check | Result |
|---|---|---|
| 2026-12-11 | Git initialized, 114 files / 2.26 MB committed | ✅ `407e4c1` |
| 2026-12-11 | Pushed to private GitHub repo | ✅ `Hariharan024/smart-bulk` |
| 2026-12-11 | Services listening + health 200 (earlier in session) | ✅ 5432/4000/5173/8081 |
| 2026-12-11 | Services state at doc time | ❌ all stopped |
| 2026-12-11 | Architecture and status docs authored from source | ✅ |

Previously recorded (not re-run during documentation; write tests mutate the DB):

| Check | Result |
|---|---|
| Auth smoke suite | 22/22 passed |
| Broad smoke suite | 38/38 passed |
| Resident `tsc --noEmit` | passed |
| Admin production build | passed |

## Known risks

| Risk | Impact | Mitigation |
|---|---|---|
| Ops run inside OneDrive Desktop | Sync conflicts, file locks | Pause sync or move to a plain folder |
| No migrations directory | Schema drift, risky resets | F-01 baseline migration |
| `JWT_SECRET` in local `.env` | Session forgery if leaked | Keep out of git (done); rotate if exposed |
| Seed credentials in repo | Demo accounts usable | Fine for private repo; change before public |
| No rate limiting | Brute-force login | Phase 7 |
| Resident cart shared across accounts | Wrong-cart bug | F-02 per-user + server cart |
| `npm test` points to missing `tests/` | CI would fail | Add tests or fix the script |

## Changelog

### 2026-12-11
- Added root `README.md`, `docs/ARCHITECTURE.md`, `docs/STATUS.md`.
- Initialized Git, added `.gitignore`, pushed private repo.
- Documented existing simulated payment endpoint (`POST /api/orders/:id/pay`).
- Confirmed services were stopped at documentation time.
