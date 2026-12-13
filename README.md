<div align="center">

# EventBook — Event Ticket Booking System

**A full-stack live event marketplace & ticket booking platform with real-time seat availability, atomic bookings, and an admin operations console.**

[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)

[Features](#-features) • [Architecture](#-architecture) • [Quick Start](#-quick-start) • [API Explorer](#-api-explorer) • [Testing](#-testing) • [Deployment](#-deployment)

</div>

---

## ✨ Features

| Area | Capabilities |
| :--- | :--- |
| **Authentication & RBAC** | JWT authentication (`USER` / `ADMIN` roles), secure bcrypt password hashing, protected routes, and split-panel auth screens with password visibility toggle. |
| **Event Discovery** | Frosted-glass top navigation, editorial category cover cards, quick category pills (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), and expandable filters (venue, date range, price range, pagination). |
| **Atomic Ticket Booking** | Live seat availability bars, quantity stepper with instant total calculation, price-locked booking snapshots (`ticketPriceCents`, `totalPriceCents`), and DB-enforced check constraints preventing overselling. |
| **Booking Wallet** | Ticket-stub cards with status filtering (`All`, `Confirmed`, `Cancelled`) and self-service cancellations before event start that atomically return seats. |
| **Admin Console** | Full CRUD for events (`Create`, `Edit`, `Delete`), **Add Seats** capacity modal, and visibility across both upcoming and past events. |

---

## 🏗 Architecture

```mermaid
flowchart LR
    U["Browser (React + Vite + Tailwind)"] -->|"Axios + JWT Bearer"| API["Express API (/api)"]
    API -->|"Zod Validation & RBAC"| CTRL["Controllers"]
    CTRL --> SVC["Services (Business Rules)"]
    SVC --> REPO["Repositories (Prisma ORM)"]
    REPO --> DB[("PostgreSQL 16")]
```

<details>
<summary><strong>📁 Project Directory Structure (click to expand)</strong></summary>

```text
Incubyte_2/
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # Schema & DB check constraint migrations
│   │   ├── schema.prisma        # User, Event, Booking models
│   │   └── seed.js              # Admin user & sample 2027 events
│   ├── src/
│   │   ├── config/              # Environment, Prisma client, Swagger spec
│   │   ├── errors/              # AppError hierarchy (400/401/403/404/409)
│   │   ├── middleware/          # authenticate, authorizeAdmin, validate, errorHandler
│   │   └── modules/             # auth, events, bookings (routes/controller/service/repo)
│   └── tests/                   # Jest unit & Supertest integration suites
├── frontend/
│   ├── cypress/                 # E2E test suites
│   └── src/
│       ├── api/client.ts        # Axios instance + interceptors
│       ├── components/          # Layout, EventCard, ProtectedRoute, UI primitives
│       ├── context/             # AuthContext
│       ├── pages/               # Events, EventDetail, MyBookings, Admin, Auth
│       ├── types/               # Shared TypeScript interfaces
│       └── utils/               # Category visual themes
├── nginx/                       # Production reverse proxy config
├── docker-compose.yml           # Local Postgres services
└── docker-compose.prod.yml      # Production stack
```

</details>

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** `>= 20`
- **PostgreSQL** `16` (local service or Docker Compose)

<details open>
<summary><strong>1️⃣ Backend Setup (Port 3000)</strong></summary>

```bash
cd backend
cp .env.example .env      # Update DATABASE_URL & TEST_DATABASE_URL if needed
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev               # Starts nodemon src/server.js
```

- Health check: `http://localhost:3000/api/health`
- Swagger API Docs: `http://localhost:3000/api/docs`

</details>

<details open>
<summary><strong>2️⃣ Frontend Setup (Port 5173)</strong></summary>

```bash
cd frontend
cp .env.example .env      # Optional; Vite proxies /api -> http://localhost:3000
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

</details>

<details>
<summary><strong>🔑 Default Admin Credentials (Seeded for Development)</strong></summary>

| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@example.com` | `admin123` |

> Regular users can register directly from `/register` (public sign-up always assigns the `USER` role).

</details>

---

## 📡 API Explorer

All responses use a uniform error envelope on failure:

```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Validation failed",
    "details": [{ "field": "tickets", "message": "Tickets must be at least 1" }]
  }
}
```

<details>
<summary><strong>🔐 Auth Endpoints (`/api/auth`)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` and receive a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive a JWT |

</details>

<details>
<summary><strong>🎫 Events Endpoints (`/api/events`)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Bearer JWT | List upcoming events (`?page=1&limit=10`, admins may pass `includePast=true`) |
| `GET` | `/api/events/search` | Bearer JWT | Search & filter (`q`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`) |
| `GET` | `/api/events/:id` | Bearer JWT | Get single event details |
| `POST` | `/api/events` | `ADMIN` | Create an event (codes normalized to uppercase) |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event metadata (`name`, `venue`, `category`, `startsAt`, `price`) |
| `DELETE` | `/api/events/:id` | `ADMIN` | Delete event (`409 Conflict` if confirmed bookings exist) |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically increment `totalSeats` and `seatsAvailable` |
| `POST` | `/api/events/:id/book` | Bearer JWT | Atomically reserve seats and create a confirmed booking |

</details>

<details>
<summary><strong>🧾 Bookings Endpoints (`/api/bookings`)</strong></summary>

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/me` | Bearer JWT | Paginated bookings for the logged-in user (`?page=1&limit=10`) |
| `POST` | `/api/bookings/:id/cancel` | Owner JWT | Cancel a confirmed booking before event start and restore seats |

</details>

---

## 🧪 Testing

| Suite | Command | Scope |
| :--- | :--- | :--- |
| **Backend Tests** | `cd backend && npm test` | `9` Jest suites (`102` unit & integration tests) |
| **Backend Lint** | `cd backend && npm run lint` | ESLint across `src/` and `tests/` |
| **Frontend Tests** | `cd frontend && npm test -- --run` | `6` Vitest suites (`52` component & page tests) |
| **Frontend Build** | `cd frontend && npm run build` | Strict TypeScript (`tsc`) + Vite production bundle |
| **Frontend Lint** | `cd frontend && npm run lint` | ESLint (`--max-warnings 0`) |
| **Cypress E2E** | `cd frontend && npm run e2e` | End-to-end flows (`frontend/cypress/e2e/`) |

---

## 🐳 Deployment

<details>
<summary><strong>Production Docker Compose & Environment Variables</strong></summary>

```bash
export POSTGRES_PASSWORD=your_secure_password
export JWT_SECRET=your_secure_jwt_secret_min_32_chars
export FRONTEND_URL=https://yourdomain.com

docker-compose -f docker-compose.prod.yml up -d
```

| Variable | Description | Required |
| :--- | :--- | :--- |
| `POSTGRES_PASSWORD` | PostgreSQL database password | Yes |
| `JWT_SECRET` | JWT signing secret (`>= 32` characters) | Yes |
| `JWT_EXPIRES_IN` | Token expiration (default: `7d`) | No |
| `FRONTEND_URL` | Allowed CORS origin | Yes |

Reverse proxy rules (SSL, security headers, rate limiting) are configured in [`nginx/nginx.conf`](nginx/nginx.conf), and CI/CD is defined in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml).

</details>

---

## 🛠 Troubleshooting

<details>
<summary><strong>Common Local Dev Issues</strong></summary>

- **Test database missing (`ticketbooking_test`):** Ensure PostgreSQL is running and create the `ticketbooking_test` database matching `TEST_DATABASE_URL` in `backend/.env` before running `cd backend && npm test`.
- **Running backend dev server:** Run `npm run dev` inside `backend/` (rather than `nodemon app.js`, which passes `app.js` as an extra CLI arg to `src/server.js`).
- **Enable Prisma SQL query logs:** Set `PRISMA_LOG_QUERIES=true` in `backend/.env` if you want raw SQL logs in development.

</details>
