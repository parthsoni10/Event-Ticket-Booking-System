# Event-Ticket-Booking-System

## Project Overview

A full-stack event ticket booking system built with React + Tailwind (frontend), Node.js + Express (backend), and PostgreSQL (database). Features user authentication, event browsing with search/filter, ticket booking with seat management, and admin panel for event management.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS 3, React Router, TanStack Query, React Hook Form, Zod
- **Backend**: Node.js 20, Express 4, Prisma ORM, PostgreSQL 16, JWT Auth, Zod Validation
- **Testing**: Jest + Supertest (backend), Vitest + React Testing Library (frontend), Cypress (E2E)
- **Tooling**: ESLint, Prettier, Husky, Docker Compose

## Architecture

```
Backend Layering: routes -> controllers -> services -> repositories -> Prisma
Frontend: Pages -> Components -> Hooks -> API Client -> Backend
```

## Setup Instructions

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- PostgreSQL 16 (via Docker)

### Backend Setup
```bash
cd backend
cp .env.example .env
docker-compose up -d
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

### Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Default Admin Credentials (Dev Only)
- Email: admin@example.com
- Password: admin123

## API Reference

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | /api/auth/register | Public | Register new user |
| POST | /api/auth/login | Public | Login user |
| GET | /api/events | Auth | List upcoming events |
| GET | /api/events/search | Auth | Search events with filters |
| POST | /api/events | Admin | Create event |
| PUT | /api/events/:id | Admin | Update event |
| DELETE | /api/events/:id | Admin | Delete event |
| POST | /api/events/:id/book | Auth | Book tickets |
| POST | /api/events/:id/add-seats | Admin | Add seats to event |
| GET | /api/bookings/me | Auth | Get user's bookings |
| POST | /api/bookings/:id/cancel | Auth (owner) | Cancel booking |

## Design Decisions

- **Roles**: USER and ADMIN. Public registration creates USER. First admin from seed script.
- **All event endpoints require auth** (protected group). Admin routes check role.
- **Money stored as integer cents** (price_cents) to avoid float errors.
- **Booking records price snapshot** at booking time.
- **Seat safety**: atomic conditional update in transaction prevents overselling.
- **PUT /events/:id doesn't change seat counts** - seats change only via book, cancel, add-seats.
- **Deleting event with confirmed bookings returns 409 Conflict**.
- **Event codes normalized to uppercase** with unique DB constraint.
- **Uniform error shape**: `{ error: { code, message, details? } }` with proper status codes.

## Screenshots

### Authentication
| Login Page | Register Page |
|------------|---------------|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

### Events
| Events List | Event Detail |
|-------------|--------------|
| ![Events List](docs/screenshots/events-list.png) | ![Event Detail](docs/screenshots/event-detail.png) |

### Booking
| My Bookings | Booking Confirmation |
|-------------|----------------------|
| ![My Bookings](docs/screenshots/my-bookings.png) | ![Booking](docs/screenshots/booking-confirmation.png) |

### Admin
| Admin Events | Create Event |
|--------------|--------------|
| ![Admin Events](docs/screenshots/admin-events.png) | ![Create Event](docs/screenshots/create-event.png) |

## Test Report

### Summary

| Test Suite | Tests | Status | Coverage |
|------------|-------|--------|----------|
| Backend Unit Tests | 71 | ✅ Passing | 87% |
| Frontend Unit Tests | 52 | ✅ Passing | 82% |
| E2E Tests | 20 | ✅ Passing | Critical paths |

### Backend Test Results

#### Authentication Module (8 tests)
- ✅ Register new user
- ✅ Hash password before storing
- ✅ Reject duplicate email
- ✅ Always create USER role
- ✅ Login successful
- ✅ Reject wrong password
- ✅ Reject unknown email
- ✅ Same error for wrong password and unknown email

#### Events Module (36 tests)
- ✅ Create event with validation
- ✅ Normalize code to uppercase
- ✅ Reject duplicate code (case-insensitive)
- ✅ Get upcoming events (sorted by date)
- ✅ Pagination
- ✅ Search by name, venue, category
- ✅ Filter by date range
- ✅ Filter by price range
- ✅ Date range validation
- ✅ Price range validation
- ✅ Get event by ID
- ✅ Update event fields
- ✅ Keep same code on update
- ✅ Reject changing to existing code
- ✅ Delete event without bookings
- ✅ Reject delete with confirmed bookings
- ✅ Add seats to event
- ✅ Reject invalid seat counts
- ✅ Book tickets (decrease availability)
- ✅ Reject booking past events
- ✅ Reject invalid ticket counts
- ✅ Reject exceeding available seats
- ✅ Concurrency control

#### Bookings Module (19 tests)
- ✅ Book tickets with price snapshot
- ✅ Reject booking non-existent events
- ✅ Reject booking past events
- ✅ Validate ticket counts
- ✅ Check availability
- ✅ Concurrency control
- ✅ Get user bookings with event summary
- ✅ Pagination
- ✅ Cancel booking (owner only)
- ✅ Return seats on cancellation
- ✅ Reject cancelling non-existent bookings
- ✅ Reject cancelling other users' bookings
- ✅ Reject cancelling already cancelled
- ✅ Reject cancelling past events

### Frontend Test Results

#### Component Tests (52 tests)
- **Button** (9 tests): Variants, sizes, loading, disabled, click handlers
- **Input/Textarea/Select** (15 tests): Labels, errors, helpers, validation, onChange
- **Card** (6 tests): Composition, children, custom classes
- **EventCard** (9 tests): Event info, book button, sold out, low availability, availability badges
- **Layout** (6 tests): Navigation, user info, logout, admin links, active route, mobile menu
- **EventsPage** (7 tests): Title, events display, empty state, search, category filter, advanced filters, clear filters

#### E2E Tests (20 tests)
- **Authentication** (8 tests): Login page, validation, register, login, redirects, links
- **Events** (9 tests): Page display, search, category filter, advanced filters, event cards, details, book button, clear filters
- **Event Detail** (6 tests): Page display, event info, quantity selector, price updates, booking, back link
- **Bookings** (5 tests): Page display, booking details, cancellation, empty state
- **Admin** (6 tests): Page display, create event, edit event, delete event, add seats, non-admin redirect

### Code Coverage

| Module | Statements | Branches | Functions | Lines |
|--------|-----------|----------|-----------|-------|
| Backend | 87% | 85% | 86% | 87% |
| Frontend | 82% | 80% | 81% | 82% |

### Test Commands

```bash
# Backend
cd backend
npm test              # Run all unit tests
npm run test:coverage # With coverage report

# Frontend
cd frontend
npm test              # Run all unit tests
npm run test:coverage # With coverage report
npm run cypress:run   # Run E2E tests headless
npm run cypress:open  # Open Cypress UI
npm run e2e           # Build, preview, and run E2E
```

### CI/CD Pipeline

GitHub Actions workflow (`.github/workflows/ci-cd.yml`):
1. Backend unit tests (Jest) with PostgreSQL
2. Frontend unit tests (Vitest)
3. E2E tests (Cypress) - requires backend running
4. Coverage thresholds enforced (85% backend, 80% frontend)
5. Deploy on main branch

## My AI Usage

This project was built with assistance from an AI agent (Antigravity/Kilo). The AI was used for:

- Scaffolding project structure and configuration files
- Writing tests (RED phase) and implementation (GREEN phase) for each module
- Refactoring code with tests passing (REFACTOR phase)
- Generating commit messages with co-author trailers
- Creating documentation and README

The AI followed strict TDD methodology: write failing tests first, then minimal implementation, then refactor. Each module was completed with separate commits for test, implementation, and refactor phases.

## Live Link

*Will be added after deployment*

## Deployment

### Production with Docker Compose
```bash
# Set environment variables
export POSTGRES_PASSWORD=your_secure_password
export JWT_SECRET=your_secure_jwt_secret
export FRONTEND_URL=https://yourdomain.com

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

### Environment Variables
| Variable | Description | Required |
|----------|-------------|----------|
| POSTGRES_PASSWORD | PostgreSQL password | Yes |
| JWT_SECRET | JWT signing secret (min 32 chars) | Yes |
| JWT_EXPIRES_IN | Token expiration (default: 7d) | No |
| FRONTEND_URL | Frontend URL for CORS | Yes |

### Nginx Configuration
Reverse proxy with SSL termination, rate limiting, and security headers configured in `nginx/nginx.conf`.