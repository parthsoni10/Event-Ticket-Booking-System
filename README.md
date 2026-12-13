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
    API->>DB: Atomic conditional update (seatsAvailable >= tickets)
    alt Insufficient seats
        DB-->>API: P2025 (0 rows matched)
        API-->>FE: 409 Conflict ("Not enough seats available")
    else Seats reserved
        API->>DB: Create CONFIRMED booking with price snapshot
        API-->>FE: 201 Created (Booking + Event summary)
        FE-->>User: Toast confirmation & updated seat count
    end
```

<details>
<summary><strong>📁 Project Directory Structure (click to expand)</strong></summary>

```text
Incubyte_2/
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
│   │   │   ├── bookings/                  # Book tickets, list my bookings, cancel booking
│   │   │   └── events/                    # Event CRUD, search filters, mapper, add-seats
│   │   ├── utils/                         # asyncHandler, clock, jwt, money, pagination, password
│   │   ├── app.js                         # Express app setup (no-store API caching, Swagger)
│   │   └── server.js                      # HTTP server & graceful shutdown
│   └── tests/
│       ├── integration/                   # Supertest API & DB constraint suites
│       ├── setup/                         # Test DB lifecycle, factories, Jest setup
│       └── unit/                          # Auth, Events, Filters, Bookings service tests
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
├── prompts/                               # Exported Antigravity AI session prompts
├── .gitignore
└── README.md
```

</details>

---

## 🔒 Concurrency Control & Seat Safety

Concurrent requests for limited seats or simultaneous booking cancellations are guarded across three layers:

| Layer | Mechanism | File Reference |
| :--- | :--- | :--- |
| **1. Atomic Conditional Seat Decrement** | `bookSeats(id, tickets)` executes a single conditional `UPDATE` (`WHERE id = :id AND seatsAvailable >= :tickets`). PostgreSQL locks the `Event` row during the update; if another request claims the seats first, Prisma throws `P2025`, which returns `null` and triggers `409 Conflict` (`"Not enough seats available"`). | [`events.repository.js`](backend/src/modules/events/events.repository.js), [`bookings.service.js`](backend/src/modules/bookings/bookings.service.js) |
| **2. Atomic Conditional Cancellation** | `cancelBooking(id, userId)` updates only when `status = 'CONFIRMED'` and ownership matches (`WHERE id = :id AND userId = :userId AND status = 'CONFIRMED'`). Duplicate concurrent cancel calls hit `P2025` and return `409 Conflict`, preventing double seat refunds. | [`bookings.repository.js`](backend/src/modules/bookings/bookings.repository.js), [`bookings.service.js`](backend/src/modules/bookings/bookings.service.js) |
| **3. PostgreSQL `CHECK` Constraints & Compensation** | Database constraints enforce `"seatsAvailable" >= 0`, `"totalSeats" > 0`, and `"tickets" > 0`. If booking row creation fails after `bookSeats` succeeds, `bookTickets` compensates by calling `returnSeats`. | [`migration.sql`](backend/prisma/migrations/20261213000000_add_seat_constraints/migration.sql), [`bookings.service.js`](backend/src/modules/bookings/bookings.service.js) |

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

## 📸 Screenshots & UI Walkthrough

| Screen | Route | Highlights |
| :--- | :--- | :--- |
| **Login & Register** | `/login`, `/register` | Split-panel frosted-glass auth cards with sample event pass preview and password visibility toggle |
| **Browse Events** | `/events` | Category poster cards, floating tear-off calendar chips, quick category pills, and expandable search filters |
| **Event Detail & Checkout** | `/events/:id` | Event venue/date cards, seat progress bar, and sticky frosted-glass ticket quantity checkout |
| **My Bookings** | `/bookings` | Ticket-stub layout with date stubs, status filter tabs (`All`, `Confirmed`, `Cancelled`), and one-click cancel |
| **Admin Console** | `/admin/events`, `/admin/events/new`, `/admin/events/:id/edit` | Full event CRUD, **Add Seats** modal, and visibility across upcoming and past events |

---

## 🧪 Test Report

| Layer | Command | Verified Results |
| :--- | :--- | :--- |
| **Backend Tests** | `cd backend && npm test` | **9 Jest suites / 102 tests passing** (Auth, Events, Filters, Bookings, DB Constraints, Error Handling, API Integration) |
| **Backend Lint** | `cd backend && npm run lint` | ESLint across `src/` and `tests/` (`0` errors) |
| **Frontend Build** | `cd frontend && npm run build` | Strict TypeScript (`tsc`) + Vite production bundle passing |
| **Frontend Tests** | `cd frontend && npm test -- --run` | **6 Vitest suites / 52 tests passing** (Button, Input/Select/Textarea, Card, EventCard, Layout, EventsPage) |
| **Frontend Lint** | `cd frontend && npm run lint` | ESLint with `--max-warnings 0` (`0` errors, `0` warnings) |
| **E2E Specs** | `cd frontend && npm run e2e` | 5 Cypress E2E spec files (`auth`, `events`, `event-detail`, `bookings`, `admin`) |

---

## 🤖 My AI Usage

This project was developed with assistance from Antigravity AI across the following activities:

- **TDD Scaffolding & Module Implementation:** Structured module-by-module following Red-Green-Refactor cycles (session exports preserved in [`prompts/`](prompts)).
- **Debugging & Hardening:** Identified and fixed request validation mismatches (`validate` source bindings), search filter edge cases, booking creation/cancellation atomicity, PostgreSQL check constraints, and React Router future flags.
- **UI/UX Refinement:** Designed and implemented the frosted-glass navigation, editorial event cards, ticket-stub booking wallet, and responsive layouts.
- **Documentation:** Authored architecture diagrams, API documentation, and setup instructions in this README.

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
