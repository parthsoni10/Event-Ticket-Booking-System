<div align="center">

# 🎟️ EventBook — Event Ticket Booking System

**A full-stack live event marketplace and ticket booking platform built with React, TypeScript, Tailwind CSS, Express, Prisma, and PostgreSQL — featuring frosted-glass UI design, atomic seat reservations, price-locked bookings, and an admin operations console.**

[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.18-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.10-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)

[Features](#-features) • [Architecture](#-architecture) • [Concurrency Control](#-concurrency-control--seat-safety) • [Database Schema](#-database-schema) • [Quick Start](#-quick-start) • [API Reference](#-api-reference) • [Test Report](#-test-report) • [My AI Usage](#-my-ai-usage) • [Deployment](#-deployment)

</div>

---

## ✨ Features

| Module | Highlights |
| :--- | :--- |
| **🔐 Authentication & RBAC** | JWT bearer authentication (`USER` and `ADMIN` roles), bcrypt password hashing, role-guarded React routes (`ProtectedRoute`), and split-panel auth views with live ticket preview and password visibility toggles. |
| **🎨 Frosted-Glass Editorial UI** | Sticky frosted-glass top navigation (`backdrop-filter: blur`), warm stone canvas, category-styled event poster covers (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), tear-off calendar date chips, and responsive mobile drawer. |
| **🔍 Event Search & Discovery** | Real-time search by event name, quick category filter pills, and expandable advanced filters for venue, date range (`dateFrom` / `dateTo`), price range (`minPrice` / `maxPrice`), and pagination. |
| **⚡ Atomic Ticket Booking** | Sticky glass checkout panel with quantity stepper, instant order total calculation, live seat availability bars, price-snapshot persistence (`ticketPriceCents`, `totalPriceCents`), and PostgreSQL check constraints preventing overselling. |
| **🧾 Booking Wallet** | Ticket-stub layout with date stubs, status filter tabs (`All`, `Confirmed`, `Cancelled`), and self-service cancellations before event start that atomically restore seats. |
| **🛠️ Admin Operations Console** | Full event CRUD (`Create`, `Edit`, `Delete`), **Add Seats** capacity modal, visibility across both upcoming and past events (`includePast=true`), and `409 Conflict` protection when confirmed bookings exist. |

---

## 🏗 Architecture

### Layered Application Flow

```mermaid
flowchart LR
    UI["React 18 + Vite + Tailwind CSS"] -->|"Axios + JWT Bearer"| PROXY["Vite Proxy (/api) or API URL"]
    PROXY --> MW["Express Middleware (Helmet, CORS, Morgan, Rate Limit)"]
    MW --> VAL["Zod Request Validation (body / query / params)"]
    VAL --> AUTH["JWT Auth & Admin RBAC"]
    AUTH --> CTRL["Controllers"]
    CTRL --> SVC["Services (Business Rules)"]
    SVC --> REPO["Repositories (Prisma ORM)"]
    REPO --> DB[("PostgreSQL 16")]
```

### Atomic Ticket Booking & Cancellation Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as Express API
    participant DB as PostgreSQL

    User->>FE: Select quantity & click Book Tickets
    FE->>API: POST /api/events/:id/book { tickets }
    API->>DB: Verify event exists & has not started
    rect rgb(239, 246, 255)
        Note over API,DB: Single Prisma $transaction (createWithSeatReservation)
        API->>DB: Conditional updateMany (seatsAvailable >= tickets)
        alt Insufficient seats (count === 0)
            API-->>FE: 409 Conflict ("Not enough seats available")
        else Seats reserved (count === 1)
            API->>DB: Insert CONFIRMED booking with price snapshot
            API-->>FE: 201 Created (Booking + Event summary)
            FE-->>User: Toast confirmation & updated seat count
        end
    end
```

<details>
<summary><strong>📁 Project Directory Structure (click to expand)</strong></summary>

```text
Event-Ticket-Booking-System/
├── .github/workflows/
│   └── ci-cd.yml                          # GitHub Actions CI pipeline (Jest, Vitest, Cypress)
├── backend/
│   ├── prisma/
│   │   ├── migrations/                    # Initial schema + DB check constraints migrations
│   │   ├── schema.prisma                  # User, Event, Booking models & enums
│   │   └── seed.js                        # Seeds default ADMIN user & sample 2027 events
│   ├── src/
│   │   ├── config/                        # Env validation, Prisma client, Swagger config
│   │   ├── errors/AppError.js             # Structured HTTP error classes (400/401/403/404/409)
│   │   ├── middleware/                    # authenticate, authorizeAdmin, validate, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/                      # Register & login routes, schemas, service, repo
│   │   │   ├── bookings/                  # Transactional booking, my bookings, transactional cancel
│   │   │   └── events/                    # Event CRUD, search filters, mapper, add-seats
│   │   ├── utils/                         # asyncHandler, clock, jwt, money, pagination, password
│   │   ├── app.js                         # Express app setup (no-store API caching, Swagger)
│   │   └── server.js                      # HTTP server & graceful shutdown
│   └── tests/
│       ├── integration/                   # API, DB constraints, and real-DB concurrency tests
│       ├── setup/                         # Test DB lifecycle, factories, Jest setup
│       └── unit/                          # Auth, Events, Filters, Bookings service tests
├── docs/
│   ├── screenshots/                       # Captured UI screenshots (01-login .. 07-past-event)
│   └── test-report/                       # Raw Jest & Vitest coverage logs
├── frontend/
│   ├── cypress/                           # E2E specs (auth, events, detail, bookings, admin)
│   ├── src/
│   │   ├── api/client.ts                  # Typed Axios client + JWT & 401 interceptors
│   │   ├── components/
│   │   │   ├── events/EventCard.tsx       # Editorial event card with date chip & progress bar
│   │   │   ├── layout/Layout.tsx          # Sticky frosted-glass navbar & mobile drawer
│   │   │   ├── ui/                        # Button, Card, Input, Select, Textarea
│   │   │   └── ProtectedRoute.tsx         # Auth & admin route guard
│   │   ├── context/AuthContext.tsx        # Session state & localStorage persistence
│   │   ├── pages/                         # Events, EventDetail, MyBookings, Admin, Login, Register
│   │   ├── types/index.ts                 # Shared TypeScript interfaces
│   │   └── utils/categoryTheme.ts         # Category color palettes & badges
│   ├── index.html
│   ├── tailwind.config.js
│   └── vite.config.ts
├── prompts/                               # Kilo Code module exports + Antigravity session log
├── .gitignore
└── README.md
```

</details>

---

## 🔒 Concurrency Control & Seat Safety

Booking reserves seats and inserts the booking inside **one database transaction**. Cancellation changes the status (only if still `CONFIRMED` and owned by the caller) and returns the seats inside **one database transaction**. Both behaviours are verified against real PostgreSQL in [`bookings.concurrency.test.js`](backend/tests/integration/bookings.concurrency.test.js).

| Layer | Mechanism | File Reference |
| :--- | :--- | :--- |
| **1. Transactional Seat Reservation** | `createWithSeatReservation()` runs `tx.event.updateMany` (`WHERE id = :id AND seatsAvailable >= :tickets`) and `tx.booking.create` inside a single `prisma.$transaction`. If `count === 0`, `null` is returned and `BookingsService.bookTickets` throws `409 Conflict`; if the insert fails, the seat decrement rolls back automatically. | [`bookings.repository.js`](backend/src/modules/bookings/bookings.repository.js), [`bookings.service.js`](backend/src/modules/bookings/bookings.service.js) |
| **2. Transactional Cancellation** | `cancelWithSeatReturn()` runs `tx.booking.updateMany` (`WHERE id = :id AND userId = :userId AND status = 'CONFIRMED'`) and increments `seatsAvailable` inside a single `prisma.$transaction`. Duplicate concurrent cancel calls see `count === 0` and return `409 Conflict`, ensuring seats are returned only once. | [`bookings.repository.js`](backend/src/modules/bookings/bookings.repository.js), [`bookings.service.js`](backend/src/modules/bookings/bookings.service.js) |
| **3. PostgreSQL `CHECK` Constraints** | Database constraints enforce `"seatsAvailable" >= 0`, `"totalSeats" > 0`, and `"tickets" > 0` as a hard invariant at the PostgreSQL layer. | [`migration.sql`](backend/prisma/migrations/20261213000000_add_seat_constraints/migration.sql) |

---

## 🗄️ Database Schema

```mermaid
erDiagram
    User ||--o{ Booking : "places"
    Event ||--o{ Booking : "receives"

    User {
        uuid id PK
        string name
        string email UK
        string passwordHash
        enum role "USER | ADMIN"
        datetime createdAt
    }

    Event {
        uuid id PK
        string code UK
        string name
        string venue
        enum category "CONCERT | CONFERENCE | SPORTS | THEATRE"
        datetime startsAt
        int priceCents
        int totalSeats "CHECK > 0"
        int seatsAvailable "CHECK >= 0"
        datetime createdAt
        datetime updatedAt
    }

    Booking {
        uuid id PK
        uuid userId FK
        uuid eventId FK
        int tickets "CHECK > 0"
        int ticketPriceCents
        int totalPriceCents
        enum status "CONFIRMED | CANCELLED"
        datetime bookedAt
        datetime cancelledAt
    }
```

### Key Integrity Rules
- **Integer Cents Storage:** Prices are stored in `priceCents`, `ticketPriceCents`, and `totalPriceCents` to eliminate floating-point rounding drift.
- **Database Check Constraints:** Enforced at PostgreSQL level via migration (`Event_seatsAvailable_check`, `Event_totalSeats_check`, `Booking_tickets_check`).
- **Price Snapshot:** Each booking locks in `ticketPriceCents` and `totalPriceCents` at purchase time so later admin price updates never alter historical receipts.
- **Uppercase Event Codes:** All event codes are normalized to uppercase with a unique index.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** `>= 20.0.0`
- **PostgreSQL** `16` running locally (with two databases: `ticketbooking_dev` and `ticketbooking_test` for tests)

<details open>
<summary><strong>1️⃣ Backend Setup (http://localhost:3000)</strong></summary>

```bash
cd backend
cp .env.example .env
# Edit backend/.env with your local PostgreSQL credentials for DATABASE_URL and TEST_DATABASE_URL

npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

- **Health Check:** `http://localhost:3000/api/health`
- **Interactive Swagger UI:** `http://localhost:3000/api/docs`

</details>

<details open>
<summary><strong>2️⃣ Frontend Setup (http://localhost:5173)</strong></summary>

```bash
cd frontend
cp .env.example .env    # Optional; Vite proxies /api -> http://localhost:3000 automatically
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

</details>

<details>
<summary><strong>⚙️ Environment Variables Reference</strong></summary>

#### `backend/.env`
| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string for development | `postgresql://postgres:1234@localhost:5432/ticketbooking_dev?schema=public` |
| `TEST_DATABASE_URL` | PostgreSQL connection string for Jest integration tests | `postgresql://postgres:1234@localhost:5432/ticketbooking_test?schema=public` |
| `JWT_SECRET` | Secret key for signing JWTs (min 32 chars in prod) | `your-super-secret-jwt-key` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `PORT` | Express server port | `3000` |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@example.com` |
| `ADMIN_PASSWORD` | Seeded admin password | `admin123` |
| `ADMIN_NAME` | Seeded admin display name | `Admin User` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:5173` |
| `PRISMA_LOG_QUERIES` | Optional SQL query logging (`true` / `false`) | `false` |

#### `frontend/.env`
| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | Backend API base URL (leave `/api` for Vite proxy in dev) | `/api` |

</details>

<details>
<summary><strong>🔑 Default Seeded Credentials (Development Only)</strong></summary>

| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@example.com` | `admin123` |

> Public sign-up on `/register` always creates a standard `USER` account.

</details>

---

## 📡 API Reference

All failed requests return a consistent error format:

```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Validation failed",
    "details": [
      { "field": "tickets", "message": "Tickets must be at least 1" }
    ]
  }
}
```

<details>
<summary><strong>🔐 Authentication Endpoints (<code>/api/auth</code>)</strong></summary>

| Method | Path | Access | Body | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | Registers a `USER` and returns `{ user, token }` (`201`) |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | Authenticates credentials and returns `{ user, token }` (`200`) |

</details>

<details>
<summary><strong>🎫 Events Endpoints (<code>/api/events</code>)</strong></summary>

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Bearer JWT | Paginated upcoming events (`?page=1&limit=10`; admins may pass `includePast=true`) |
| `GET` | `/api/events/search` | Bearer JWT | Search & filter (`q`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `page`, `limit`) |
| `GET` | `/api/events/:id` | Bearer JWT | Retrieve single event details by UUID |
| `POST` | `/api/events` | `ADMIN` | Create event (`code`, `name`, `venue`, `category`, `startsAt`, `price`, `totalSeats`) |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event metadata (`code`, `name`, `venue`, `category`, `startsAt`, `price`) |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete event (returns `409 Conflict` if confirmed bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Increment `totalSeats` and `seatsAvailable` (`{ seats }`) |
| `POST` | `/api/events/:id/book` | Bearer JWT | Reserve `{ tickets }` seats atomically and create a `CONFIRMED` booking (`201`) |

</details>

<details>
<summary><strong>🧾 Bookings Endpoints (<code>/api/bookings</code>)</strong></summary>

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/me` | Bearer JWT | Get paginated bookings for the authenticated user (`?page=1&limit=10`) |
| `POST` | `/api/bookings/:id/cancel` | Owner JWT | Cancel a `CONFIRMED` booking before `startsAt` and restore seats to the event |

</details>

---

## 📸 Screenshots

| Screen | Screenshot |
| :--- | :--- |
| **Sign In** | ![Login](docs/screenshots/01-login.jpg) |
| **Browse Events** | ![Browse Events](docs/screenshots/02-events.jpg) |
| **Advanced Search Filters** | ![Advanced Filters](docs/screenshots/03-events-filters.jpg) |
| **Event Detail & Checkout** | ![Event Detail](docs/screenshots/04-event-detail.jpg) |
| **Booking Confirmation** | ![Booking Confirmed](docs/screenshots/05-booking-confirmed.jpg) |
| **My Bookings Wallet** | ![My Bookings](docs/screenshots/06-my-bookings.jpg) |
| **Past Event Booking Guard** | ![Past Event Guard](docs/screenshots/07-past-event.jpg) |

---

## 🧪 Test Report

Run on **2026-12-13** with **Node v24.15.0** and **PostgreSQL 16**. Raw command outputs are saved in [`docs/test-report/`](docs/test-report/).

| Suite | Command | Result |
| :--- | :--- | :--- |
| **Backend (Jest + Supertest, real PostgreSQL)** | `cd backend && npm test -- --coverage` | **10 suites / 104 tests passed** (`87.87%` lines, `87.34%` statements, `81.48%` functions, `69.28%` branches; global 85% branch/function threshold in `jest.config.js` not met) — output: [`docs/test-report/backend.txt`](docs/test-report/backend.txt) |
| **Backend Lint** | `cd backend && npm run lint` | Passed (`0` errors) |
| **Frontend Build** | `cd frontend && npm run build` | `tsc && vite build` passed (`0` TypeScript errors) |
| **Frontend (Vitest)** | `cd frontend && npx vitest run --coverage` | **6 suites / 52 tests passed** (`30.51%` lines overall across all frontend files; `97.9%–100%` on tested UI components; global 80% threshold in `vite.config.ts` not met without page-level unit tests) — output: [`docs/test-report/frontend.txt`](docs/test-report/frontend.txt) |
| **Frontend Lint** | `cd frontend && npm run lint` | Passed (`0` errors, `0` warnings) |
| **E2E (Cypress)** | `cd frontend && npm run e2e` | 5 E2E specs defined (`auth`, `events`, `event-detail`, `bookings`, `admin`); not executed in this local run |

---

## 🤖 My AI Usage

**Tools:** **Kilo Code** (used during the initial module-by-module build across Modules 0–8 and 12) and **Antigravity** (Google's agentic IDE, used for end-to-end debugging, single-transaction concurrency hardening, UI redesign, and documentation).

**How I used AI**
- **Planning & Initial Build (Kilo Code, Modules 0–8 & 12):** Followed a module-by-module implementation plan with Red-Green-Refactor steps to scaffold the Express layered backend (`routes -> controllers -> services -> repositories -> Prisma`), PostgreSQL schema, React + Tailwind pages, and initial unit/integration/E2E test suites.
- **Debugging & Hardening (Antigravity):** Diagnosed and fixed `validate()` middleware source mismatches (`body` vs `query`/`params`) that caused `400 Bad Request` on `GET /api/bookings/me`, event edits, and deletes; fixed empty query-parameter price filtering (`maxPrice: ''` converting to `0`); wired `POST /api/events/:id/book` through `BookingsController.bookTickets`; populated edit-event form fields; added React Router v7 future flags; and eliminated `304` stale-cache responses on `/api`.
- **Concurrency Control:** Replaced the initial two-step booking/cancellation calls + manual compensation with single-transaction methods (`createWithSeatReservation` and `cancelWithSeatReturn` using `prisma.$transaction` and conditional `updateMany`), backed by real PostgreSQL concurrency tests in `backend/tests/integration/bookings.concurrency.test.js`.
- **UI Redesign & Documentation:** Redesigned the frontend into a frosted-glass editorial layout (`EventBook`) and drafted architecture diagrams, API tables, and setup docs, which I verified against the live running app and screenshots.

**What I wrote or decided myself**
- Chose integer cents storage (`priceCents`, `ticketPriceCents`, `totalPriceCents`) and immutable booking price snapshots, `409 Conflict` when deleting events with confirmed bookings, strict `USER` role enforcement on public registration, and replacing the initial AI-looking dashboard layout with a human-crafted frosted-glass ticketing UI and removing unnecessary Docker/Nginx overhead for local/managed deployment.

**Reflection**
- *What worked:* AI accelerated repetitive CRUD scaffolding, test boilerplate, and full-stack refactoring once guided by clear architecture boundaries and real browser testing.
- *What went wrong:* Running the app end-to-end exposed bugs that mocked unit tests missed—specifically validation wrapper mismatches on route `query`/`params`, empty filter strings collapsing `maxPrice` to `0`, a blank edit form, and a two-step booking/seat update that originally lacked a single database transaction until replaced with `createWithSeatReservation` / `cancelWithSeatReturn` and tested concurrently against PostgreSQL.
- *What I would do differently:* Run the full app and real-DB integration tests after every module instead of relying on mocked unit tests, and ensure consistent `Co-authored-by` trailers from the very first commit.

**Transparency notes**
- Earlier Kilo Code module commits in git history did not include `Co-authored-by` trailers even though AI assisted; later commits and this review flag that transparently.
- [`prompts/`](prompts/) contains the module summaries exported during the Kilo Code phase (`module-0-foundation.json` through `module-8-frontend-tests.json` and `module-12-e2e-tests-deployment.json`; modules 9–11 were consolidated into modules 8 and 12) alongside [`prompts/antigravity-session-prompts.json`](prompts/antigravity-session-prompts.json) and [`prompts/README.md`](prompts/README.md) documenting the Antigravity debugging, UI redesign, and concurrency-hardening prompts.

---

## ☁️ Deployment

This project deploys cleanly to any managed Node + static hosting + PostgreSQL stack without custom Dockerfiles or Nginx proxies:

1. **PostgreSQL Database:** Provision a managed PostgreSQL 16 database (e.g., Neon, Supabase, Render Postgres, or Railway) and run:
   ```bash
   cd backend
   npx prisma migrate deploy
   npm run db:seed
   ```
2. **Backend API (Render / Railway / Fly.io):**
   - Root directory: `backend`
   - Build command: `npm ci && npx prisma generate`
   - Start command: `npm start`
   - Set production `DATABASE_URL`, `TEST_DATABASE_URL`, `JWT_SECRET`, and `FRONTEND_URL`.
3. **Frontend SPA (Vercel / Netlify / Cloudflare Pages):**
   - Root directory: `frontend`
   - Build command: `npm ci && npm run build`
   - Output directory: `dist`
   - Set `VITE_API_URL` to your deployed backend `/api` URL (e.g., `https://api.yourdomain.com/api`).

---

## 🛠 Troubleshooting

<details>
<summary><strong>Common Setup & Runtime Solutions</strong></summary>

- **`Database ticketbooking_test does not exist` when running backend tests:** Create the `ticketbooking_test` database in PostgreSQL matching `TEST_DATABASE_URL` in `backend/.env`, then re-run `cd backend && npm test`.
- **Starting the backend dev server:** Run `npm run dev` inside `backend/` (rather than `nodemon app.js`, which passes `app.js` as an extra CLI argument to `src/server.js`).
- **Live seat counts not updating / `304` responses:** Already handled in `backend/src/app.js` via `app.set('etag', false)` and `Cache-Control: no-store` on `/api` routes.
- **Inspecting Prisma SQL queries in dev:** Set `PRISMA_LOG_QUERIES=true` in `backend/.env` and restart the server.

</details>
