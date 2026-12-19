# Immo Atlas — Real Estate Platform

Production-grade real estate marketplace (Zillow / Mubawab style) for listings in Morocco.

```
immo-atlas/
├── backend/    Laravel 13 REST API · Sanctum (SPA cookie auth) · MySQL 8
├── frontend/   React 19 (Vite) · Tailwind CSS 4 · React Router 7 · Leaflet · Axios · Lucide
└── tools/      gen_seed.py — validates and syncs the shared seed dataset
```

## Quick start

### 1. Preview the UI instantly (no backend)

```bash
cd frontend
cp .env.example .env          # VITE_USE_MOCK=true
npm install
npm run dev                   # http://localhost:5173
```

Mock mode serves the exact API contract from `src/mock/mockAdapter.js`, built from the same
`seed.json` the Laravel seeders use. Changes live in memory (reset on reload).

### 2. Full stack

**Requirements:** PHP 8.3+, Composer, MySQL 8, Node 20+.

```bash
# Backend
cd backend
composer install
cp .env.example .env          # set DB_* credentials
php artisan key:generate
mysql -e "CREATE DATABASE immo_atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
php artisan migrate:fresh --seed
php artisan storage:link
php artisan serve             # http://localhost:8000
php artisan queue:work        # separate terminal: image variants + e-mails

# Frontend
cd ../frontend
cp .env.example .env
# set VITE_USE_MOCK=false and VITE_API_URL=http://localhost:8000
npm install && npm run dev
```

> Sanctum cookie auth requires the SPA and API on the same top-level domain.
> Use `localhost` for both (not `127.0.0.1` for one and `localhost` for the other).
> In production set `SESSION_DOMAIN=.yourdomain.ma`, `SANCTUM_STATEFUL_DOMAINS=app.yourdomain.ma`,
> `FRONTEND_URL=https://app.yourdomain.ma`.

### Demo accounts (password: `password`)

| Role | Email |
|---|---|
| Admin | admin@immo.ma |
| Agency owner (Atlas Prestige) | karim@atlasprestige.ma |
| Agency owner (Palmeraie Estates) | leila@palmeraie-estates.ma |
| Agent (Atlas Prestige) | sofia@atlasprestige.ma |
| Private owner | youssef@gmail.com |
| Client | imane@gmail.com |

## Backend architecture

| Layer | Location | Notes |
|---|---|---|
| Migrations | `database/migrations/2026_12_13_*` | Matches the Phase 1 schema: composite search index, geo index, FULLTEXT (MySQL), CHECK constraints |
| Enums | `app/Enums` | Backed enums cast on models (`TransactionType`, `PropertyType`, `ListingStatus`, `ModerationStatus`, …) |
| Models | `app/Models` | `Property` holds the domain logic: `scopeFilter`, `scopeWithinBounds`, `approve()`, `reject()`, `markAs()`, `pricePerSqm()` |
| Form Requests | `app/Http/Requests` | All validation + `authorize()` via policies; honeypot on inquiries |
| Policies | `app/Policies` | Agency owners manage their agents' listings and leads |
| Services | `app/Services` | `PropertySearchService` (same filters for list and map), `ImageService`, `AnalyticsService` |
| Jobs | `app/Jobs/ProcessPropertyImage` | GD → WebP variants (480 / 1024 / 1920 px), queued |
| Notifications | `app/Notifications` | New lead to agent; listing approved/rejected to owner |
| Resources | `app/Http/Resources` | Stable JSON contract; moderation fields only visible to owner/admin |
| Routes | `routes/api.php` | Public · `auth:sanctum` · `role:agency,owner,admin` · `role:admin` |

**Moderation rule:** new listings are `pending`. Editing a *sensitive* field
(title, description, price, type, location) on an approved listing sends it back to review.
Every transition is logged in `moderation_logs`.

**Rate limits:** login 10/min, register 6/min, inquiries 5/min and 30/day per IP, API 120/min.

## Frontend architecture

```
src/
├── lib/            api.js (Axios + CSRF + 401/419 interceptors), format.js, icons.js
├── services/       One module per API area (auth, property, favorite, dashboard, admin)
├── context/        AuthContext, FavoritesContext (optimistic), ToastContext
├── hooks/          useFetch (abortable), useDebounce, useCities/useFeatures (cached)
├── components/
│   ├── ui/         Button, Field/Input/Select/Textarea/Segmented, Modal, Badge, Pagination, Img…
│   ├── layout/     Navbar, Footer, PublicLayout, AppShell (dashboard + admin), RequireAuth
│   ├── property/   PropertyCard, SearchFilters, PropertyMap, ImageGallery, MortgageCalculator,
│   │               ContactAgent (WhatsApp / phone reveal / message modal), LocationPicker, ImageManager
│   └── charts/     Dependency-free AreaChart, BarList, StatCard
├── pages/          Home, Search, PropertyDetail, Favorites, Auth, NotFound
│   ├── dashboard/  Overview, Listings, ListingForm, Inquiries
│   └── admin/      Analytics, Moderation, Users, Agencies
└── mock/           mockAdapter.js + seed.json (VITE_USE_MOCK=true)
```

- **Search state lives in the URL** (`/search?city=marrakech&type=riad&max_price=5000000`), so results are shareable and the back button works.
- **Map ↔ list sync:** hovering a card highlights its price pin and the reverse; "Search as I move the map" adds a `bbox` filter.
- **Route-level code splitting:** Leaflet and the dashboards load only when needed.

## Editing seed data

`frontend/src/mock/seed.json` is the source of truth. Edit it, then run `python3 tools/gen_seed.py`:
it checks that every listing is a built property in Morocco priced in MAD, and copies the file to
`backend/database/data/seed.json`.
