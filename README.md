# Event-Ticket-Booking-System

## Project Overview

A full-stack event ticket booking system built with React + Tailwind (frontend), Node.js + Express (backend), and PostgreSQL (database). Features user authentication, event browsing with search/filter, ticket booking with seat management, and admin panel for event management.

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS 3, React Router, TanStack Query, React Hook Form, Zod
- **Backend**: Node.js 20, Express 4, Prisma ORM, PostgreSQL 16, JWT Auth, Zod Validation
- **Testing**: Jest + Supertest (backend), Vitest + React Testing Library + MSW (frontend)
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

*Screenshots will be added in Module 12*

## Test Report

*Test report will be added in Module 12*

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