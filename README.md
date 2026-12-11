# stubs — Event Ticket Booking System

A full-stack event ticketing app built test-first for the **TDD Kata: Event Ticket Booking System**.
People can register, browse and search upcoming events, book tickets, and cancel bookings.
Admins can create, edit and delete events and release extra seats.

![Events dashboard](docs/screenshots/01-dashboard-admin.jpg)

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Running the tests](#running-the-tests)
- [API reference](#api-reference)
- [Business rules and design decisions](#business-rules-and-design-decisions)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (signed in)**

- Register and log in (JWT, bcrypt-hashed passwords)
- Dashboard of upcoming events, soonest first
- Search by name and filter by category, venue, date range and price range (combinable)
- Book tickets with a ticket-count picker bounded by the seats left. The **Book** button is disabled when an event is sold out or has started
- **My bookings**: every booking with its status, and a **Cancel** button only where cancellation is still allowed

**Admins**

- Create, edit and delete events
- Add seats to an event, which also reopens a sold-out event

**Quality**

- 130 automated tests (95 backend, 35 frontend), about 96% / 94% line coverage
- Red → green → refactor commit history
- Responsive UI, keyboard-accessible dialogs, and a consistent `{ "error": "..." }` shape for every API error

## Tech stack

| Layer    | Choice                                                                                   |
| -------- | ---------------------------------------------------------------------------------------- |
| Backend  | Node.js 22.13+ / 24, TypeScript, Express 5                                               |
| Database | SQLite through Node's built-in `node:sqlite` driver: a real file database, no native build step |
| Auth     | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`                                             |
| Validation | `zod`                                                                                  |
| Frontend | React 19, React Router, Tailwind CSS v4, Vite                                            |
| Tests    | Vitest, Supertest (API), Testing Library + jsdom (UI), V8 coverage                       |

## Project structure

```
.
├── backend/
│   ├── src/
│   │   ├── app.ts               # composition root: wires repos → services → routes
│   │   ├── server.ts            # HTTP entrypoint
│   │   ├── config.ts            # environment configuration
│   │   ├── errors.ts            # domain errors carrying HTTP status codes
│   │   ├── money.ts             # decimal ↔ integer-cents helpers
│   │   ├── db/                  # SQLite connection, migrations, transactions
│   │   ├── repositories/        # SQL persistence (users, events, bookings)
│   │   ├── services/            # business rules (auth, events, bookings, tokens)
│   │   ├── middleware/          # authentication, admin guard, error handler
│   │   ├── routes/              # thin HTTP adapters
│   │   ├── validation/          # zod request schemas
│   │   └── scripts/seed.ts      # creates the admin account + sample events
│   └── tests/                   # API-level specs (Supertest)
├── frontend/
│   └── src/
│       ├── api/                 # fetch client, endpoint functions, types
│       ├── auth/                # session context
│       ├── components/          # EventCard, BookingDialog, filters, dialogs…
│       ├── pages/               # Events, My bookings, Login, Register
│       ├── hooks/ lib/          # small utilities (clock, debounce, formatting)
│       └── test/                # fixtures and fetch mocks
├── docs/
│   ├── TEST_REPORT.md           # latest test + coverage output
│   └── screenshots/
├── prompts/                     # AI chat history (see "My AI Usage")
└── scripts/test-report.sh       # regenerates docs/TEST_REPORT.md
```

The backend is layered: **routes → services → repositories**. Services contain all business rules and know
nothing about HTTP or SQL. Repositories contain all SQL. Dependencies (database, clock, JWT secret) are
injected through `createApp()`, so tests can build a fresh app with a throw-away database and a controllable clock.

## Getting started

### Prerequisites

- **Node.js 22.13 or newer** (developed on Node 24). The built-in `node:sqlite` module is required.
- npm

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env          # then set JWT_SECRET to a long random string
npm run seed                  # creates the admin user and sample events
npm run dev                   # http://localhost:4000
```

Environment variables (`backend/.env`):

| Variable         | Default                 | Purpose                                         |
| ---------------- | ----------------------- | ----------------------------------------------- |
| `PORT`           | `4000`                  | API port                                        |
| `DATABASE_FILE`  | `./data/events.db`      | SQLite database file (created automatically)    |
| `JWT_SECRET`     | dev-only fallback       | Token signing secret (**required in production**) |
| `JWT_EXPIRES_IN` | `1d`                    | Token lifetime                                  |
| `CORS_ORIGIN`    | allow all               | Allowed browser origin, e.g. `http://localhost:5173` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin@12345` | Admin account created by `npm run seed` |

> Public registration always creates a normal user. Admin accounts come only from the seed script
> (or by updating `users.role` in the database).

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

In development, Vite proxies `/api` to `http://localhost:4000`, so no extra configuration is needed.
For a production build pointing at a deployed API, set `VITE_API_URL` (see `frontend/.env.example`) and run `npm run build`.

### 3. Log in

Open http://localhost:5173 and either create an account or sign in as the seeded admin
(`admin@example.com` / `Admin@12345` unless you changed it in `.env`).

## Running the tests

```bash
cd backend  && npm test                # API specs
cd frontend && npm test                # UI specs
npm run test:coverage                  # in either folder, with a coverage table + HTML report in coverage/
./scripts/test-report.sh               # from the repo root: regenerates docs/TEST_REPORT.md
```

Latest results ([full report](docs/TEST_REPORT.md)):

| Suite    | Tests      | Statements | Branches | Functions | Lines  |
| -------- | ---------- | ---------- | -------- | --------- | ------ |
| Backend  | 95 passed  | 96.4%      | 92.7%    | 96.6%     | 96.9%  |
| Frontend | 35 passed  | 93.6%      | 91.8%    | 93.0%     | 95.5%  |

Backend tests exercise the real HTTP stack and a real SQLite engine. Each test gets its own fresh database,
and one spec also checks that a file-backed database persists across restarts.

## API reference

All endpoints except auth and `/api/health` require `Authorization: Bearer <token>`.
Errors are always JSON: `{ "error": "human readable message" }`.

| Method | Path                         | Who    | Description |
| ------ | ---------------------------- | ------ | ----------- |
| POST   | `/api/auth/register`         | public | `{ name, email, password }` → `201 { user, token }` |
| POST   | `/api/auth/login`            | public | `{ email, password }` → `{ user, token }` |
| GET    | `/api/events`                | user   | Upcoming events, soonest first |
| GET    | `/api/events/search`         | user   | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET    | `/api/events/:id`            | user   | One event |
| POST   | `/api/events`                | admin  | Create: `{ code, name, venue, category, startsAt, ticketPrice, seatsAvailable }` |
| PUT    | `/api/events/:id`            | admin  | Update any of `code, name, venue, category, startsAt, ticketPrice` |
| DELETE | `/api/events/:id`            | admin  | Delete event (and its bookings) → `204` |
| POST   | `/api/events/:id/book`       | user   | `{ tickets: 2 }` → `201` booking |
| POST   | `/api/events/:id/add-seats`  | admin  | `{ seats: 50 }` → updated event |
| GET    | `/api/bookings/me`           | user   | Caller's bookings, newest first, with event summary and `cancellable` flag |
| POST   | `/api/bookings/:id/cancel`   | owner  | Cancel → updated booking |

Status codes: `400` validation or business-rule violation, `401` missing/invalid token, `403` not allowed,
`404` not found, `409` conflict (duplicate email or event code, booking already cancelled).

Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `other`.

## Business rules and design decisions

- **Unique event code.** Enforced in the service, which returns a clear `409`, and by a `UNIQUE COLLATE NOCASE` column, so `rock-1` and `ROCK-1` clash.
- **Ticket count.** Must be a whole number ≥ 1 and ≤ seats available. Strings such as `"2"` are rejected rather than coerced. On any failure the seat count is unchanged.
- **No overselling.** The seat check and decrement are one conditional `UPDATE … WHERE seats_available + ? >= 0` inside a transaction, together with the booking insert.
- **No past events.** An event whose start time is now or earlier cannot be booked, and its bookings can no longer be cancelled. Events also cannot be created or moved into the past.
- **Price locked at booking.** `totalPrice` = ticket price at booking time × tickets. Money is stored as **integer cents** to avoid floating-point drift (`0.1 + 0.2`).
- **Cancellation.** Only the booking's owner can cancel, admins included. It works only before the event starts and only once. It sets `status = cancelled`, records `cancelledAt`, and returns the tickets to the event.
- **Seats change only through bookings and add-seats.** `PUT /api/events/:id` rejects `seatsAvailable`, so admins can't silently overwrite counts that bookings depend on.
- **Deleting an event** removes its bookings (`ON DELETE CASCADE`). The UI warns about this before deleting.
- **Testable time.** Services take a `now()` function, so tests can move the clock to check the "already started" rules.
- **Security basics.** Passwords are hashed with bcrypt. Login uses one generic message for unknown email and wrong password. Users are re-loaded on each request, so deleted accounts lose access immediately. The server refuses to start in production without `JWT_SECRET`. All SQL is parameterised, and LIKE wildcards in search input are escaped.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/00-login.jpg) **Login** | ![Dashboard](docs/screenshots/01-dashboard-admin.jpg) **Events dashboard (admin view)** |
| ![Booking dialog](docs/screenshots/02-booking-dialog.jpg) **Choosing tickets** | ![Sold out](docs/screenshots/03-sold-out.jpg) **Sold-out event: Book disabled** |
| ![My bookings](docs/screenshots/04-my-bookings.jpg) **My bookings** | ![New event](docs/screenshots/05-admin-new-event.jpg) **Admin: new event** |

## My AI Usage

<!-- TODO(author): review and personalise this section; it must reflect your own experience. -->

### Tools used

- **Claude Code (Anthropic Claude Opus 5.5)**, used as a pair-programmer in the terminal / desktop app.

### How I used it

- **Planning:** I gave Claude the kata brief and discussed the architecture: the stack choice, the routes → services → repositories layering, money stored in cents, and the injectable clock for time-based rules.
- **Writing tests first:** for each feature (auth, event management, search, bookings, config) Claude drafted the failing spec, which was committed as the *red* step before any implementation existed.
- **Implementation:** Claude then wrote the code to make each suite pass (the *green* commit), followed by separate *refactor* commits where useful.
- **Frontend:** Claude built the React components and pages and their Testing Library specs, then checked the running app in a browser, including at phone width, and fixed layout issues it found.
- **Docs:** this README draft and the test-report script.

Every commit where AI helped carries a `Co-Authored-By` trailer, and the full chat history is in [`prompts/`](prompts/).

### Reflection

<!-- TODO(author): replace with your own reflection, e.g. what you reviewed or changed by hand,
     where the AI was most and least helpful, and what you'd do differently. -->

_To be written by the author._
