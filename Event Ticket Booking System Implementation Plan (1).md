# Event Ticket Booking System: Implementation Plan

*TDD Kata for Incubyte. Stack: React + Tailwind, Node.js + Express, PostgreSQL, all in plain JavaScript (no TypeScript). Written to be executed module by module by an Antigravity agent, with a commit and push after each module.*

## 1. How to use this plan

Give the agent this whole document once as project context, then ask it to work on **one module at a time**. Every module follows the same loop:

1. **PLAN**: the agent restates the module scope, files to touch, and test list. You approve.
2. **RED**: write failing tests only. Run them, confirm they fail for the right reason. Commit as `test:`.
3. **GREEN**: write the minimum code to pass. Commit as `feat:` or `fix:`.
4. **REFACTOR**: clean up, rename, extract, add comments. Tests stay green. Commit as `refactor:`.
5. **VERIFY**: run the full suite plus lint, check coverage, tick the module's Done-when list.
6. **PUSH**: once you approve the module, export the session into `prompts/`, push the module branch, merge it into `main`, push `main` and tag the module. Commands are in section 9.

The assessment checks your commit history for this Red, Green, Refactor pattern, so never combine test and implementation in one commit.

### Non-negotiable rules from the assessment

- **New repository**, first commit dated after you received the assessment. Do not reuse any old kata repo.
- **Real database** (PostgreSQL). No in-memory DB, including in tests.
- **AI co-author trailer** on every commit where the agent helped (format in section 9).
- **`prompts/` folder** at the repo root with your Antigravity conversation history **exactly as exported**. Do not summarise, edit or convert it. You may redact secrets, personal info and local file paths.
- **README** must include: project explanation, setup for backend and frontend, screenshots, a section titled exactly **My AI Usage**, and a test report.
- Tests first, SOLID, meaningful comments and names, frequent descriptive commits.

## 2. Architecture and decisions

| Area | Choice | Why |
| --- | --- | --- |
| Backend | Node 20, plain JavaScript (CommonJS), Express 4 | JavaScript as you chose; JSDoc comments document inputs and outputs, and CommonJS works with Jest and Prisma without extra config |
| Database | PostgreSQL 16 | Required real DB; transactions give safe seat counting |
| ORM and migrations | Prisma | Query client, migrations, seed script |
| Validation | Zod | One schema per request validates input and gives clear errors |
| Auth | JWT (jsonwebtoken) + bcryptjs | Token-based, as required |
| Backend tests | Jest, Supertest | API-level tests against the real test DB |
| Frontend | React 18, Vite, JavaScript (JSX), Tailwind CSS 3 | Matches the brief, fast dev loop |
| Frontend tests | Vitest, React Testing Library, MSW | Component tests with mocked API |

### Layering (backend)

`routes -> controllers -> services -> repositories -> Prisma`

- **Routes** map URLs to controllers and attach middleware.
- **Controllers** parse the request, call a service, shape the response. No business logic.
- **Services** hold all business rules. Unit-testable with a fake repository.
- **Repositories** are the only layer that touches Prisma (Dependency Inversion: a service receives its repository through its constructor, so tests can pass a fake).

### Key design decisions (write these in the README)

- **Roles**: `USER` and `ADMIN`. Public registration always creates `USER`. The first admin comes from the seed script using env variables.
- **All event endpoints require a token**, because the brief marks the Events group as Protected. Admin-only routes additionally check the role.
- **Money** is stored as integer cents (`price_cents`) to avoid float errors. The API accepts and returns `price` as a decimal number and the mapper converts.
- **Booking records a price snapshot**: `ticket_price_cents` at booking time, and `total_price_cents = ticket_price_cents * tickets`.
- **Seat safety**: booking uses one transaction with an atomic conditional update (`seats_available >= n` in the WHERE clause). Two simultaneous bookings can never oversell.
- **PUT /events/:id does not change seat counts.** Seats change only through book, cancel and add-seats. This avoids inconsistent counts.
- **Deleting an event** with confirmed bookings returns `409 Conflict`. Document this choice.
- **Event codes** are normalised to upper case and have a unique DB constraint, plus a friendly service-level check that returns `409`.
- **Uniform error shape**: `{ error: { code, message, details? } }` with correct status codes (400, 401, 403, 404, 409, 422).

### JavaScript conventions

- Backend uses CommonJS (`require` and `module.exports`). Frontend uses ES modules, with JSX in `.jsx` files.
- Document every service and helper function with JSDoc (`@param`, `@returns`, `@throws`), since there are no types.
- Validate every request body, params and query with Zod before the service runs.
- Frontend components declare their props with `prop-types`.
- ESLint and Prettier enforce one style. Lint must pass before each push.

## 3. Database schema

```
users
  id (uuid, pk) | name | email (unique) | password_hash | role (USER|ADMIN) | created_at

events
  id (uuid, pk) | code (unique) | name | venue | category (CONCERT|CONFERENCE|SPORTS|THEATRE)
  starts_at (timestamptz) | price_cents (int >= 0) | total_seats (int) | seats_available (int >= 0)
  created_at | updated_at

bookings
  id (uuid, pk) | user_id (fk) | event_id (fk) | tickets (int >= 1)
  ticket_price_cents | total_price_cents | status (CONFIRMED|CANCELLED)
  booked_at | cancelled_at (nullable)
```

Indexes: `events(starts_at)`, `events(category)`, `bookings(user_id)`, `bookings(event_id)`. Add a CHECK constraint `seats_available >= 0`.

## 4. API contract

| Method | Path | Access | Notes |
| --- | --- | --- | --- |
| POST | /api/auth/register | Public | name, email, password. Returns user and token |
| POST | /api/auth/login | Public | email, password. Returns user and token |
| GET | /api/events | Auth | Upcoming events only, paginated, sorted by date |
| GET | /api/events/search | Auth | Query params below |
| POST | /api/events | Admin | Create. Rejects duplicate code (409) |
| PUT | /api/events/:id | Admin | Update details. Rejects duplicate code (409) |
| DELETE | /api/events/:id | Admin | 409 if confirmed bookings exist |
| POST | /api/events/:id/book | Auth | Body `{ "tickets": 2 }` |
| POST | /api/events/:id/add-seats | Admin | Body `{ "seats": 50 }` |
| GET | /api/bookings/me | Auth | Current user's bookings with event summary |
| POST | /api/bookings/:id/cancel | Auth (owner) | Only before event starts, only once |

**Search params**: `q` (matches name), `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `page`, `limit`. Register `/search` **before** `/:id` in the router or Express will treat the word search as an id.

**Booking rules to enforce in order**: event exists (404), event not started (409), tickets is an integer >= 1 (400), tickets <= seats available (409). Seats must not change on any rejection.

**Cancel rules**: booking exists (404), caller is the owner (403), status is CONFIRMED (409 if already cancelled), event not started (409). Then set CANCELLED and add the tickets back to the event, all in one transaction.

## 5. Libraries to use

**Backend runtime**: express, cors, helmet, morgan (or pino-http), express-rate-limit (on auth routes), dotenv, zod, bcryptjs, jsonwebtoken, @prisma/client, swagger-ui-express (optional API docs).

**Backend dev**: prisma, nodemon, jest, supertest, cross-env, eslint, eslint-plugin-jest, prettier, jest-html-reporter (for the test report).

**Frontend runtime**: react, react-dom, react-router-dom, axios, @tanstack/react-query, react-hook-form, @hookform/resolvers, zod, react-hot-toast, lucide-react, date-fns, clsx, prop-types (checks component props, since there is no TypeScript). Optional for polish: framer-motion.

**Frontend dev**: vite, @vitejs/plugin-react, tailwindcss, postcss, autoprefixer, vitest, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, jsdom, msw, @vitest/coverage-v8, eslint, eslint-plugin-react, eslint-plugin-react-hooks, prettier.

**Tooling**: husky and lint-staged (optional), docker-compose for Postgres.

## 6. Folder structure

```
event-ticket-booking/
  README.md
  docker-compose.yml            # Postgres for dev and test
  .gitignore                    # node_modules, .env, coverage, dist
  prompts/                      # raw Antigravity exports, untouched
  docs/screenshots/
  docs/test-report/
  backend/
    package.json  jest.config.js  .eslintrc.cjs  .prettierrc  .env.example
    prisma/
      schema.prisma  seed.js  migrations/
    src/
      app.js                    # builds Express app (used by tests)
      server.js                 # starts listening
      config/        env.js  db.js
      middleware/    authenticate.js  authorizeAdmin.js  validate.js  errorHandler.js  notFound.js
      errors/        AppError.js  (NotFoundError, ConflictError, ForbiddenError ...)
      utils/         jwt.js  password.js  money.js  asyncHandler.js  clock.js  pagination.js
      modules/
        auth/        auth.routes.js  auth.controller.js  auth.service.js  auth.schemas.js  user.repository.js
        events/      events.routes.js  events.controller.js  events.service.js  events.schemas.js  events.repository.js  events.mapper.js
        bookings/    bookings.routes.js  bookings.controller.js  bookings.service.js  bookings.schemas.js  bookings.repository.js
    tests/
      setup/         globalSetup.js  testDb.js  factories.js
      unit/          auth.service.test.js  events.service.test.js  bookings.service.test.js
      integration/   auth.api.test.js  events.api.test.js  search.api.test.js  bookings.api.test.js
  frontend/
    package.json  index.html  vite.config.js  tailwind.config.js  postcss.config.js  .eslintrc.cjs  .env.example
    src/
      main.jsx  App.jsx  index.css
      api/           client.js  auth.api.js  events.api.js  bookings.api.js
      context/       AuthContext.jsx
      hooks/         useEvents.js  useBookings.js  useDebounce.js
      routes/        ProtectedRoute.jsx  AdminRoute.jsx
      components/
        layout/      Navbar.jsx  Footer.jsx  PageShell.jsx
        ui/          Button.jsx  Input.jsx  Modal.jsx  Badge.jsx  Spinner.jsx  EmptyState.jsx  Skeleton.jsx
        events/      EventCard.jsx  EventGrid.jsx  SearchFilters.jsx  BookModal.jsx
        bookings/    BookingCard.jsx
        admin/       EventForm.jsx  AddSeatsModal.jsx  ConfirmDialog.jsx
      pages/         LoginPage.jsx  RegisterPage.jsx  EventsPage.jsx  MyBookingsPage.jsx  AdminPage.jsx  NotFoundPage.jsx
      lib/           formatters.js  eventStatus.js
      constants/     index.js        # categories, roles, booking statuses
      test/          setup.js  mocks/handlers.js  mocks/server.js
```

## 7. Build modules

Each module below lists scope, tests to write first (RED), what to build (GREEN), refactor targets, and a Done-when checklist. Backend modules come first so the frontend can build on a stable, tested API.

### Module 0: Repository and tooling foundation

**Plan**: create the new repo, monorepo layout, Postgres via Docker, lint and format config, test harness. No features yet.

**Build**:

- `git init`, `.gitignore`, `prompts/` folder, root README skeleton with a headed **My AI Usage** section. Add your GitHub repo as `origin` and make the first push.
- `docker-compose.yml` with Postgres 16 and two databases: `ticketbooking_dev` and `ticketbooking_test`.
- Backend: init npm (CommonJS), install deps, Jest config, ESLint with `eslint-plugin-jest`, Prettier, `.env.example` (`DATABASE_URL`, `TEST_DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- `app.js` exposing a `GET /api/health` route.

**RED**: Supertest test that `GET /api/health` returns 200 with `{ status: 'ok' }`. Then a test that an unknown route returns the uniform 404 error shape.

**GREEN / REFACTOR**: minimal app, `notFound` and `errorHandler` middleware, `AppError` class. Split `app.js` from `server.js` so tests never open a port.

**Done when**: `npm test` runs green, `npm run lint` passes, Postgres starts with one command, first commits already carry the co-author trailer.

**Commit and push**: branch `module/00-foundation`. Commits in order: `chore: initialise repository, docker-compose and project skeleton`, `test(health): add failing health and 404 tests`, `feat(app): add health route and error middleware`, `refactor(app): split app and server`, `chore(prompts): add module 0 session export`. Then push the branch, merge into `main`, push `main` and tag `module-0-done`.

### Module 1: Database schema and test-DB harness

**Plan**: model the three tables in Prisma, create migrations, a seed script, and a test setup that runs against the real test DB.

**RED**: integration test that connects to the test DB, inserts a user, event and booking, and fails because tables or constraints are missing. Tests for: duplicate email rejected, duplicate event code rejected, negative `seats_available` rejected.

**GREEN**: write `schema.prisma`, run `prisma migrate dev`, add the CHECK constraint through a raw SQL migration. Write `seed.js` (admin from env, a handful of sample events across all four categories, some in the past for testing).

**REFACTOR**: `testDb.js` helper that truncates tables between tests; `factories.js` for `createUser`, `createEvent`, `createBooking`. Jest `globalSetup` runs `prisma migrate deploy` on the test DB. Run tests with `--runInBand`.

**Done when**: migrations apply cleanly on an empty DB, seed works, constraints are tested.

**Commit and push**: branch `module/01-database-schema`. Commits: `test(db): add failing constraint tests` -> `feat(db): add Prisma schema, migrations and seed` -> `refactor(test): add testDb helper and factories` -> `chore(prompts): add module 1 session export`. Then push, merge into `main`, push `main` and tag `module-1-done`.

### Module 2: Authentication

**Plan**: register, login, JWT middleware, admin guard.

**RED** (unit, then integration):

- Register: success returns user (no password hash) and token; duplicate email gives 409; invalid email, short password or missing name gives 400; role cannot be set from the request body.
- Login: success returns token; wrong password and unknown email both give 401 with the same message.
- `authenticate`: missing, malformed, expired or tampered token gives 401; valid token attaches `req.user`.
- `authorizeAdmin`: USER gets 403, ADMIN passes.
- Password stored hashed, never plain text.

**GREEN**: Zod schemas, `user.repository`, `auth.service` (bcrypt hash and compare, sign JWT with id and role), controller, routes, middleware.

**REFACTOR**: pass the repository into the service through its constructor so tests can swap in a fake; move jwt and password helpers to `utils/`; add `rate-limit` to auth routes.

**Done when**: all auth tests green, coverage for the module above 90%.

**Commit and push**: branch `module/02-auth`. Commits: `test(auth): add failing register, login and guard tests` -> `feat(auth): implement registration, login and JWT middleware` -> `refactor(auth): inject repository and add auth rate limit` -> `chore(prompts): add module 2 session export`. Then push, merge into `main`, push `main` and tag `module-2-done`.

### Module 3: Events CRUD (admin) and upcoming list

**Plan**: create, list upcoming, update, delete with the unique-code rule.

**RED**:

- Create: admin succeeds and `seats_available` equals `total_seats`; USER gets 403; no token gets 401; missing or invalid fields give 400 (negative price, zero seats, bad category, invalid date); **duplicate code gives 409 with a clear message** (also when the case differs).
- List: returns only future events, sorted by date; paginated; past events excluded.
- Update: admin only; 404 for unknown id; changing the code to one used by another event gives 409; keeping its own code is fine; seat fields ignored or rejected.
- Delete: admin only; 404 for unknown id; 409 when confirmed bookings exist; success otherwise.

**GREEN**: events schemas, repository, service, mapper (cents to price), controller, routes.

**REFACTOR**: extract shared pagination helper, extract `assertCodeIsUnique` in the service, keep controllers thin.

**Done when**: all business rules for events have a test, including the duplicate-code error on both create and update.

**Commit and push**: branch `module/03-events-crud`. Commits: `test(events): add failing CRUD and duplicate-code tests` -> `feat(events): implement event CRUD with unique code rule` -> `refactor(events): extract pagination and code uniqueness check` -> `chore(prompts): add module 3 session export`. Then push, merge into `main`, push `main` and tag `module-3-done`.

### Module 4: Event search

**Plan**: `GET /api/events/search` with combinable filters.

**RED**: one test per filter and one combined test: name (case-insensitive partial), venue (partial), category (exact), date range (from only, to only, both, from after to gives 400), price range (min only, max only, both, min above max gives 400), no matches returns an empty list with 200, route ordering proves `/search` is not captured by `/:id`.

**GREEN**: build a dynamic Prisma `where` object from the validated query; use `ILIKE` semantics via `mode: 'insensitive'`.

**REFACTOR**: a `buildEventFilter(query)` pure function with its own unit tests; share pagination with Module 3.

**Done when**: every filter works alone and combined, invalid ranges return clear errors.

**Commit and push**: branch `module/04-event-search`. Commits: `test(search): add failing filter tests` -> `feat(search): implement combinable event filters` -> `refactor(search): extract buildEventFilter` -> `chore(prompts): add module 4 session export`. Then push, merge into `main`, push `main` and tag `module-4-done`.

### Module 5: Bookings, cancellation and seats

**Plan**: the core business logic. Spend the most test effort here.

**RED** (write all before coding):

- Book success: seats decrease by `tickets`; booking stored with user, event, tickets, **price snapshot**, total price, timestamp, status CONFIRMED.
- Book price snapshot: change the event price afterwards, the old booking total stays unchanged.
- Book rejects and leaves seats unchanged: `tickets` is 0, negative, 1.5, a string, missing; tickets exceeds seats available; event sold out; **event already started**; unknown event.
- Booking exactly all remaining seats succeeds and event becomes sold out.
- Concurrency: fire several simultaneous booking requests for the last seats; total booked never exceeds seats and seats never go negative.
- Add seats: admin only; `seats` must be an integer >= 1; both `seats_available` and `total_seats` increase; 404 for unknown event.
- My bookings: returns only the caller's bookings, newest first, includes event name, venue and date; empty list is fine.
- Cancel success: owner cancels, status becomes CANCELLED, tickets return to event seats, `cancelled_at` set.
- Cancel rejects: another user's booking gives 403; already cancelled gives 409 and seats do not change twice; event already started gives 409; unknown booking gives 404.

**GREEN**: services using `prisma.$transaction`. Booking uses an atomic conditional decrement (`updateMany` with `seatsAvailable >= n`) and treats zero rows updated as not enough seats. Cancellation updates status only when currently CONFIRMED, then increments seats.

**REFACTOR**: extract `assertEventIsBookable(event, now)` and `assertTicketCount(n, seatsAvailable)` as pure functions; inject a `Clock` so tests control the current time; keep error classes consistent.

**Done when**: every business rule in the assessment has at least one test, concurrency test is stable, coverage above 90%.

**Commit and push**: branch `module/05-bookings`. This module is large, so run four smaller red, green and refactor rounds (book, add seats, my bookings, cancel), each with its own `test(bookings):`, `feat(bookings):` and `refactor(bookings):` commits, for example `test(bookings): add failing cancellation tests` -> `feat(bookings): implement cancellation with seat return`. End with `chore(prompts): add module 5 session export`. Then push, merge into `main`, push `main` and tag `module-5-done`.

### Module 6: Backend hardening and API docs

**Plan**: quality pass before the frontend relies on the API.

**Tasks**: add `helmet`, CORS restricted to the frontend origin, request logging, consistent error responses for Zod and Prisma errors, global coverage threshold (85%) in Jest config, optional OpenAPI docs at `/api/docs`, Postman or `.http` file under `docs/`.

**RED then GREEN**: tests for malformed JSON body (400), oversized body, unexpected server error returns 500 without leaking internals.

**Done when**: full backend suite green, coverage report generated into `docs/test-report/backend`.

**Commit and push**: branch `module/06-hardening`. Commits: `test(api): add failing malformed-body and 500 tests` -> `feat(api): add helmet, CORS, logging and error mapping` -> `docs(api): add OpenAPI docs and request collection` -> `chore(prompts): add module 6 session export`. Then push, merge into `main`, push `main` and tag `module-6-done`.

### Module 7: Frontend foundation

**Plan**: Vite React app with Tailwind, routing, API client, auth state, design system primitives.

**Build**: Tailwind config with a custom colour palette and font; `ui/` primitives (Button, Input, Modal, Badge, Spinner, Skeleton, EmptyState); axios client that attaches the token and redirects to login on 401; `AuthContext` persisting the token; `ProtectedRoute` and `AdminRoute`; `Navbar` that adapts to role and screen size.

**RED**: tests that Button shows a loading state and is disabled when asked; ProtectedRoute redirects anonymous users to `/login`; AdminRoute blocks normal users; the axios client sends the Authorization header; AuthContext restores a saved session.

**GREEN / REFACTOR**: implement, then centralise API constants in `constants/` and add JSDoc typedefs for the API objects (event, booking, user).

**Done when**: routing works, protected pages redirect correctly, component tests green.

**Commit and push**: branch `module/07-frontend-foundation`. Commits: `chore(frontend): scaffold Vite, Tailwind and Vitest` -> `test(frontend): add failing UI, routing and client tests` -> `feat(frontend): add layout, routes, auth context and API client` -> `refactor(frontend): centralise constants` -> `chore(prompts): add module 7 session export`. Then push, merge into `main`, push `main` and tag `module-7-done`.

### Module 8: Frontend authentication pages

**RED**: login form validates email and password and shows server errors (wrong credentials); register form validates fields and shows duplicate-email error; successful login stores the session and navigates to the events page; logout clears it.

**GREEN**: `LoginPage` and `RegisterPage` with react-hook-form and Zod, toast feedback, show or hide password toggle, loading state on submit.

**Done when**: you can register, log in and log out against the real backend.

**Commit and push**: branch `module/08-frontend-auth`. Commits: `test(auth-ui): add failing login and register form tests` -> `feat(auth-ui): build login and register pages` -> `refactor(auth-ui): share form field component` -> `chore(prompts): add module 8 session export`. Then push, merge into `main`, push `main` and tag `module-8-done`.

### Module 9: Events dashboard, search and booking UI

**Plan**: the main interactive experience.

**RED** (using MSW):

- Event cards show name, venue, category badge, formatted date, price, seats left.
- Search bar is debounced and filters by name; filter panel covers venue, category, date range and price range; clear-filters button resets; URL query params keep filters shareable.
- Loading skeletons, empty state and error state render.
- **Book button is disabled** when `seatsAvailable === 0` (label Sold out) and when the event has started (label Started); enabled otherwise.
- Book modal has a ticket quantity stepper limited from 1 to seats available, shows live total price, submits, then updates seats left and shows a success toast; server errors are shown clearly.

**GREEN**: `EventsPage`, `EventCard`, `EventGrid`, `SearchFilters`, `BookModal`, React Query hooks with cache invalidation after booking.

**REFACTOR**: put the sold-out and started logic into `lib/eventStatus.js` with unit tests; reuse in card and modal.

**Done when**: search, filtering and booking all work with the real API and the UI is responsive at mobile, tablet and desktop widths.

**Commit and push**: branch `module/09-events-ui`. Commits: `test(events-ui): add failing card, filter and booking modal tests` -> `feat(events-ui): build events page, search filters and booking modal` -> `refactor(events-ui): extract eventStatus helper` -> `chore(prompts): add module 9 session export`. Then push, merge into `main`, push `main` and tag `module-9-done`.

### Module 10: My Bookings page

**RED**: lists bookings with event details, tickets, total price, booked date and status badge; Cancel button appears only for CONFIRMED bookings on events that have not started; confirm dialog before cancelling; after cancelling the status updates and the event seats refresh; empty state links back to events.

**GREEN**: `MyBookingsPage`, `BookingCard`, `ConfirmDialog`, cancel mutation with optimistic or invalidated refetch.

**Done when**: the full book then cancel round trip works in the browser.

**Commit and push**: branch `module/10-my-bookings`. Commits: `test(bookings-ui): add failing list and cancel tests` -> `feat(bookings-ui): build My Bookings page with cancel flow` -> `refactor(bookings-ui): reuse confirm dialog` -> `chore(prompts): add module 10 session export`. Then push, merge into `main`, push `main` and tag `module-10-done`.

### Module 11: Admin UI

**RED**: admin link visible only to admins; event form validates all fields, shows duplicate-code error from the server; create, edit (prefilled) and delete with confirm work; **Add seats** modal validates a whole number >= 1 and updates the list; delete shows the 409 message when bookings exist.

**GREEN**: `AdminPage` with an events table, `EventForm` (create and edit modes), `AddSeatsModal`, `ConfirmDialog`.

**Done when**: an admin can complete every admin action from the UI.

**Commit and push**: branch `module/11-admin-ui`. Commits: `test(admin-ui): add failing event form and add-seats tests` -> `feat(admin-ui): build admin page with create, edit, delete and add seats` -> `refactor(admin-ui): share event form between create and edit` -> `chore(prompts): add module 11 session export`. Then push, merge into `main`, push `main` and tag `module-11-done`.

### Module 12: Polish, documentation and delivery

- Visual pass: consistent spacing, hover and focus states, subtle transitions, dark-friendly contrast, accessible labels, keyboard navigation.
- Run full backend and frontend suites with coverage and save HTML reports into `docs/test-report/`.
- Take screenshots (login, events, filters, booking modal, my bookings, admin) into `docs/screenshots/`.
- Finish the README (section 8).
- Check that `prompts/` contains every Antigravity session, unedited.
- Optional: deploy backend and database (Render, Railway or Neon) and frontend (Vercel or Netlify), add the live link.
- Submit via public GitHub link or `git bundle create <your-full-name>.bundle --all` then `git bundle verify <your-full-name>.bundle`.

**Commit and push**: branch `module/12-polish-docs`. Commits: `style: polish responsive layout and accessibility` -> `docs: add screenshots and test reports` -> `docs: finish README with My AI Usage` -> `chore(prompts): add final session exports`. Then push, merge into `main`, push `main` and tag `module-12-done`. Check the pushed repo in a private browser window before submitting.

## 8. README checklist

1. Project overview and feature list.
2. Tech stack and architecture diagram or layer description.
3. Prerequisites and local setup for **backend** (Docker DB, env file, migrate, seed, run) and **frontend** (env, install, run).
4. Default admin credentials from the seed (dev only).
5. API reference table.
6. Design decisions from section 2.
7. Screenshots.
8. **Test report**: commands, pass counts and coverage numbers, link to HTML reports.
9. **My AI Usage**: tool used (Antigravity and the model behind it), exactly how you used it per module, and an honest reflection on benefits and problems.
10. Live link if deployed.

## 9. Commit convention

Use conventional prefixes: `test:` (red), `feat:` or `fix:` (green), `refactor:`, `chore:`, `docs:`. Add the trailer after **two empty lines** at the end of the message:

```
feat(auth): implement user registration endpoint

Used the agent to scaffold the controller and service, then added
duplicate-email handling and password hashing checks by hand.


Co-authored-by: Antigravity Agent <AI@users.noreply.github.com>
```

Example history for one module: `test(events): add failing tests for duplicate event code` -> `feat(events): reject duplicate event codes on create and update` -> `refactor(events): extract assertCodeIsUnique`.

### Push after each module

Commit locally at every red, green and refactor step. Push only when the module is done and you have approved it. Replace `NN` and `name` with the module number and slug, for example `module/03-events-crud`.

```
# once, in Module 0
git remote add origin <your-github-repo-url>
git branch -M main

# start a module
git checkout main && git pull
git checkout -b module/NN-name

# each red, green and refactor step, with the AI trailer after two blank lines
git add -A
git commit -F - <<'EOF'
test(events): add failing tests for duplicate event code


Co-authored-by: Antigravity Agent <AI@users.noreply.github.com>
EOF

# when the module is done and approved
git push -u origin module/NN-name
git checkout main
git merge --no-ff module/NN-name -m "merge: module NN name"
git push origin main
git tag module-N-done
git push origin --tags
```

- Never force-push or squash. Reviewers read the history to see Red, Green, Refactor.
- Run `git status` before each commit: `.env` files, `node_modules` and `coverage` stay out.
- Export the Antigravity session into `prompts/` exactly as saved and commit it as `chore(prompts): add module N session export`.
- If a push is rejected, pull and resolve it normally. Do not overwrite the remote.

## 10. Master prompt for your Antigravity agent

Paste this at the start of the session, then say **Start Module 0**.

```
You are helping me build the Incubyte TDD Kata: Event Ticket Booking System.
Stack: Node.js + Express in plain JavaScript (NO TypeScript), PostgreSQL via Prisma,
React + Vite + Tailwind in JavaScript (JSX). Backend uses CommonJS.
Follow the attached implementation plan exactly: folder structure, libraries, schema, API
contract and business rules.

Working rules:
1. Work on ONE module at a time. Begin with a short plan and wait for my approval.
2. Strict TDD: write failing tests first and show me they fail (RED). Then the minimum code to
   pass (GREEN). Then refactor with tests green.
3. Commit locally at each step: separate commits for red, green and refactor, with conventional
   messages and the Co-authored-by trailer. Work on a branch named module/NN-name.
4. Use the real PostgreSQL test database. Never use an in-memory database.
5. Keep controllers thin, put business rules in services, database access in repositories.
   Use JSDoc comments on services and helpers. Write no .ts or .tsx files.
6. Add meaningful comments and clear names. Do not add libraries outside the plan without asking.
7. After each module: run the full test suite and lint, report coverage, tick the module's
   Done-when list, then STOP and wait for my approval.
8. When I approve a module: push the branch, merge it into main with --no-ff, push main, tag
   module-N-done and push the tags. If no remote exists yet, ask me for my GitHub repo URL
   and add it as origin. Never force-push, never rewrite history, never commit .env files.
9. Never edit or summarise files in prompts/. I will export sessions there myself.
```

## 11. Suggested order and time

| Day | Modules |
| --- | --- |
| 1 | 0, 1, 2 |
| 2 | 3, 4 |
| 3 | 5, 6 |
| 4 | 7, 8, 9 |
| 5 | 10, 11, 12 |

## 12. Final submission checklist

- [ ] Fresh repo, first commit after the assessment date
- [ ] Red, Green, Refactor visible in git log, with AI co-author trailers
- [ ] All 11 API endpoints implemented and every business rule tested
- [ ] Postgres only, no in-memory DB anywhere
- [ ] Frontend: auth, events, search and filters, book with quantity, disabled Book button, My Bookings with Cancel, admin add, update, delete and add seats
- [ ] README complete with screenshots, test report and **My AI Usage**
- [ ] `prompts/` holds every unedited AI session
- [ ] Bundle verified or public link tested in a private window

* [ ] Every module pushed on its own `module/NN-name` branch, merged into `main` and tagged
* [ ] JavaScript only: no `.ts` or `.tsx` files in the repo
