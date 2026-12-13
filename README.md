# stubs — Event Ticket Booking System

A full-stack event ticketing app built test-first for the **TDD Kata: Event Ticket Booking System**.
People can register, browse and search upcoming events, book tickets, and cancel bookings.
Admins can create, edit and delete events and release extra seats.

On top of the kata requirements, **stubs** is built around the idea of the ticket stub: a fair
waitlist for sold-out shows, real digital tickets checked in at the door, and a wall of the stubs
you've collected. See [What makes stubs different](#what-makes-stubs-different).

![Events dashboard](docs/screenshots/01-dashboard-admin.jpg)

---

## Contents

- [What makes stubs different](#what-makes-stubs-different)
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

## What makes stubs different

### 🔁 Seat Relay: a fair waitlist for sold-out events

When an event is sold out, or can't fit your whole party, you **join the line** with the number of seats you need.
When seats come back (someone cancels, or an admin adds more), they don't go to whoever refreshes
fastest. Instead:

1. They're offered to the **earliest person in line whose party fits** ("first fit").
2. They're **held for 30 minutes** and removed from the public count, so nobody can grab them.
3. A banner with a live countdown appears on every page for that person: **Claim seats** turns the hold into a normal booking.
4. If the holder doesn't claim, or leaves the line, the seats **relay to the next person**. They only go public when nobody waiting can use them.

Expiry is lazy: overdue holds are swept before each request that touches seats, so no background job or cron is needed.

![Seat offer banner](docs/screenshots/09-seat-relay-offer.jpg)

### 🎟️ Digital stubs and Door check-in

Every booking gets an unambiguous ticket code such as `STB-7KQ2-M9XD` (no 0/O or 1/I) and a **QR code**,
plus **Add to calendar** (.ics). Admins get a **Door** page:

- type the code (any case, spaces or dashes) or **scan the QR with the camera** (where the browser supports `BarcodeDetector`)
- big green **Admit N** or red **Do not admit** result, plus a live "X of Y tickets admitted" meter and a scan log
- each ticket is admitted **once**; cancelled tickets are refused; check-in opens 6h before the show and closes 12h after it
- a ticket that has been scanned can no longer be cancelled

| | |
|---|---|
| ![Digital ticket](docs/screenshots/10-digital-ticket.jpg) | ![Door check-in](docs/screenshots/11-door-admitted.jpg) |

### 🧱 Stub Wall

Events you actually went to become collectible **stubs** pinned to your wall, stamped **Scanned** if you were
checked in. Alongside them: lifetime stats (events, tickets, spend, venues, favourite kind of event) and
**badges with progress bars**: Opening Night, Regular, Genre Hopper, Venue Hopper, Bring the Crew,
Early Bird, Culture Vulture and Scanned In. Badges are a declarative rule list, so adding one is a few lines.

| | |
|---|---|
| ![Stub Wall badges](docs/screenshots/06-stub-wall-badges.jpg) | ![Stub Wall stubs](docs/screenshots/07-stub-wall-stubs.jpg) |

### 👥 Three roles, a wallet and a feed that knows you

- **Ticket buyers** pick what they like and dislike when they sign up. The home screen opens with **Picked for you**, and search still covers every live event.
- **Hosts** (event owners) sign up as hosts, create as many events as they like, and manage, top up and check in **only their own**. A **Host** dashboard shows sales per event.
- **Admins** (the site owner) get an **Admin panel** with site-wide numbers, every user (change role, delete account), every event (edit, delete) and every booking.
- Everyone has a **demo wallet**: add money (no real payment gateway yet), see the balance in the header and on the home screen, pay for tickets from it, and get automatic refunds on cancellation or when an event is cancelled.

### 🔐 Sign in with Google

Google's own "Sign in with Google" button sits on the login and sign-up pages. The backend verifies Google's ID token
itself: signature against Google's public keys, issuer, expiry, and that it was issued for this app. Then it signs the
person in, creates their account (keeping the role and likes chosen on the sign-up form), or links Google to an existing
account with the same verified email. The client id is served by `GET /api/auth/providers`, so only the backend needs it
(`GOOGLE_CLIENT_ID`). No client secret is used. In Google Cloud Console, add your site (and `http://localhost:5173`) as
**Authorized JavaScript origins** on a *Web application* OAuth client.

### ✨ Motion and feel

Built with [motion](https://motion.dev) and Lucide icons, plus adapted pieces from [Transitions.dev](https://transitions.dev),
[beUI](https://github.com/starc007/ui-components), [Bencho](https://bencho.dev) and [Horizon UI](https://github.com/horizon-ui/horizon-tailwind-react)
(see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)):

- **Loading and transitions:** skeletons that cross-fade into content, staggered lists, page transitions, a sliding nav pill.
- **Feedback:** animated balances, a slide-to-pay checkout with a success check, rolling-text and magnetic buttons, cursor spotlights on cards, a tilting digital ticket, a live mesh-gradient background (WebGL, with a static fallback).
- **Sound:** subtle interface sounds for payments and door scans, switchable in Profile.
- **Reduced motion:** everything respects the OS setting.

## Features

**Everyone (signed in)**

- Register and log in (JWT, bcrypt-hashed passwords)
- Dashboard of upcoming events, soonest first
- Search by name and filter by category, venue, date range and price range (combinable)
- Book tickets with a ticket-count picker bounded by the seats left. The **Book** button is disabled when an event is sold out or has started
- **My bookings**: every booking with its status, and a **Cancel** button only where cancellation is still allowed
- **Seat Relay** waitlist, **digital tickets** with QR and calendar export, and the **Stub Wall** (see above)

**Admins**

- Create, edit and delete events
- Add seats to an event; freed seats go to the Seat Relay line first
- **Door** check-in page with live attendance

**Quality**

- 280 automated tests (202 backend on `bun test`, 78 frontend on Vitest), about 99% / 87% line coverage
- Red → green → refactor commit history
- Responsive UI, keyboard-accessible dialogs, and a consistent `{ "error": "..." }` shape for every API error

## Tech stack

| Layer    | Choice                                                                                   |
| -------- | ---------------------------------------------------------------------------------------- |
| Runtime & tooling | **Bun** 1.2+: package manager (workspaces), script runner, backend runtime and backend test runner |
| Backend  | TypeScript run directly by Bun, Express 5                                                |
| Database | **MongoDB** (Atlas) through the official `mongodb` driver, with multi-document transactions |
| Auth     | JSON Web Tokens (`jsonwebtoken`), bcrypt via Bun's native `Bun.password`                 |
| Validation | `zod`                                                                                  |
| Frontend | React 19, React Router, Tailwind CSS v4, Vite                                            |
| Tests    | `bun test` + Supertest (API); Vitest + Testing Library + jsdom (UI)                      |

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
│   │   ├── db/                  # MongoDB connection, indexes, id counters, transactions
│   │   ├── repositories/        # SQL persistence (users, events, bookings)
│   │   ├── services/            # business rules (auth, events, bookings, waitlist,
│   │   │                        #   check-in, stub wall, badges, ticket codes, tokens)
│   │   ├── middleware/          # authentication, admin guard, error handler
│   │   ├── routes/              # thin HTTP adapters
│   │   ├── validation/          # zod request schemas
│   │   └── scripts/seed.ts      # creates the admin account + sample events
│   └── tests/                   # API-level specs (Supertest)
├── frontend/
│   └── src/
│       ├── api/                 # fetch client, endpoint functions, types
│       ├── auth/                # session context
│       ├── waitlist/            # Seat Relay context (polls for seat offers)
│       ├── components/          # EventCard, BookingDialog, filters, dialogs…
│       ├── pages/               # Events, My bookings, Stub Wall, Door, Login, Register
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

- **[Bun](https://bun.sh) 1.2 or newer** (developed on Bun 1.4): `curl -fsSL https://bun.sh/install | bash`
- **Node.js 20+** is only needed to run the frontend test suite. Vitest's jsdom environment doesn't run on Bun's runtime yet, so `bun run test` in `frontend/` launches Vitest on Node.

The repo is a Bun workspace (`backend/` and `frontend/`), so everything can be driven from the root.

### Quick start

```bash
bun install                   # installs both apps (one bun.lock at the root)
bun run seed                  # creates the admin, sample events and a demo user
bun run dev                   # API on http://localhost:4000 + web app on http://localhost:5173
```

### Configuration

The backend needs a MongoDB connection string. Copy the example env file (Bun loads `.env` automatically)
and set `MONGODB_URI` (and, for anything beyond local development, a long random `JWT_SECRET`):

```bash
cp backend/.env.example backend/.env
```

Environment variables (`backend/.env`):

| Variable         | Default                 | Purpose                                         |
| ---------------- | ----------------------- | ----------------------------------------------- |
| `PORT`           | `4000`                  | API port                                        |
| `MONGODB_URI`    | **required**            | MongoDB connection string (Atlas `mongodb+srv://…`) |
| `MONGODB_DB`     | `stubs`                 | Database name inside the cluster                |
| `GOOGLE_CLIENT_ID` | unset (Google off)    | OAuth client id for Sign in with Google         |
| `JWT_SECRET`     | dev-only fallback       | Token signing secret (**required in production**) |
| `JWT_EXPIRES_IN` | `1d`                    | Token lifetime                                  |
| `CORS_ORIGIN`    | allow all               | Allowed browser origin, e.g. `http://localhost:5173` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin@12345` | Admin account created by `bun run seed` |

> Public registration always creates a normal user. Admin accounts come only from the seed script
> (or by updating `users.role` in the database).

### Running the apps separately

```bash
cd backend  && bun run dev    # API with hot reload (bun --watch)
cd frontend && bun run dev    # Vite dev server on Bun
```

In development, Vite proxies `/api` to `http://localhost:4000`, so no extra configuration is needed.
For a production build pointing at a deployed API, set `VITE_API_URL` (see `frontend/.env.example`) and run `bun run build`.
The API needs no build step in production: `bun run start` in `backend/` runs the TypeScript directly.

### Log in

Open http://localhost:5173 and either create an account or sign in with a seeded account:

| Account | Email / password | Good for |
| ------- | ---------------- | -------- |
| Admin   | `admin@example.com` / `Admin@12345` (configurable in `.env`) | the Admin panel, moderating any event |
| Host    | `host@example.com` / `Host@12345` | owns the sample events: Host dashboard, Door check-in |
| Demo user | `sam@example.com` / `Sam@12345` | $250 demo wallet, preferences, and a Stub Wall full of past events |

To try **Seat Relay**: as Sam, join the line for the sold-out *Sunrise Music Festival*; then, as admin, add a few seats.
Sam's next page load (or within 30 seconds) shows the held-seat banner.

## Running the tests

```bash
bun run test                           # from the root: API specs, then UI specs
cd backend  && bun test                # API specs only (Bun's built-in runner)
cd frontend && bun run test            # UI specs only (Vitest on Node)
bun run test:coverage                  # in either folder, with a coverage report in coverage/
bun run test:report                    # from the root: regenerates docs/TEST_REPORT.md
```

Latest results ([full report](docs/TEST_REPORT.md)):

| Suite    | Runner              | Tests      | Functions | Lines  |
| -------- | ------------------- | ---------- | --------- | ------ |
| Backend  | `bun test`          | 202 passed | 99.0%     | 99.0%  |
| Frontend | Vitest (via `bun run`) | 78 passed | 82.6%  | 87.4%  |

(The main uncovered frontend file is the camera scanner, which needs real camera hardware.)

Backend tests exercise the real HTTP stack against a real MongoDB: `bun test` starts a throw-away in-memory
replica set ([mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server); the first run downloads a
`mongod` binary, about 90 MB, and caches it). Each test gets its own fresh database,
so tests never see each other's data, and nothing ever touches your Atlas cluster.

## API reference

All endpoints except auth and `/api/health` require `Authorization: Bearer <token>`.
Errors are always JSON: `{ "error": "human readable message" }`, with an optional `details` object for machine-readable context.

| Method | Path                         | Who    | Description |
| ------ | ---------------------------- | ------ | ----------- |
| POST   | `/api/auth/register`         | public | `{ name, email, password }` → `201 { user, token }` |
| POST   | `/api/auth/login`            | public | `{ email, password }` → `{ user, token }` |
| GET    | `/api/auth/providers`        | public | `{ google: { clientId } \| null }` |
| POST   | `/api/auth/google`           | public | `{ credential, role?, preferences? }` → `{ user, token }` (201 when the account is new) |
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
| POST   | `/api/events/:id/waitlist`   | user   | Join the Seat Relay line: `{ tickets }` → `201` entry with `position` |
| DELETE | `/api/events/:id/waitlist`   | user   | Leave the line (releases any held seats) → `204` |
| GET    | `/api/waitlist/me`           | user   | Caller's waiting / offered entries with `position` and `offerExpiresAt` |
| POST   | `/api/waitlist/:id/claim`    | owner  | Turn a held offer into a booking → `201` booking |
| POST   | `/api/check-in`              | admin  | `{ code }` → `{ booking, holder }`; refusals carry `details` (e.g. `checkedInAt`, `opensAt`) |
| GET    | `/api/events/:id/attendance` | admin  | `{ bookings, checkedInBookings, ticketsBooked, ticketsCheckedIn }` |
| GET    | `/api/me/stubs`              | user   | Stub Wall: `{ stubs, stats, badges }` |
| GET    | `/api/me`                    | user   | Profile with `role`, `preferences` and `walletBalance` |
| PUT    | `/api/me/preferences`        | user   | `{ likes, dislikes }` (categories) |
| GET    | `/api/events/for-you`        | user   | Upcoming events in liked categories (or all but dislikes) |
| GET    | `/api/wallet`                | user   | `{ balance, transactions }` |
| POST   | `/api/wallet/top-up`         | user   | Demo top-up `{ amount }` (≤ 5000) |
| GET    | `/api/host/events`           | host   | The host's own events with `ticketsSold`, `revenue`, `ticketsCheckedIn` |
| GET    | `/api/admin/overview`        | admin  | Site-wide counts, revenue and wallet totals |
| GET    | `/api/admin/users`           | admin  | Every user with role, wallet balance and activity |
| PATCH  | `/api/admin/users/:id`       | admin  | `{ role }` (not your own) |
| DELETE | `/api/admin/users/:id`       | admin  | Remove an account (not your own); frees their upcoming seats |
| GET    | `/api/admin/events`          | admin  | Every event with host and sales |
| GET    | `/api/admin/bookings`        | admin  | Every booking with buyer and event |

Event management routes (`POST/PUT/DELETE /api/events`, add-seats, check-in, attendance) accept hosts for
**their own events** and admins for any event. Registration accepts `role: "owner"` to sign up as a host and
`preferences: { likes, dislikes }`.

Status codes: `400` validation or business-rule violation, `401` missing/invalid token, `402` wallet balance too low, `403` not allowed,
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
- **Wallet.** Balances are integer cents with a non-negative `CHECK`. Every movement is written to a ledger with the balance it left. Charging happens in the same transaction as the seat change, so a short wallet (`402`) changes nothing. Cancelling, or deleting an upcoming event, refunds in full.
- **Ownership.** Events record their `owner_id`. Hosts may manage only their own events; admins may manage all. Deleting a host keeps their events (owner set to null). Deleting a user cancels their upcoming bookings and releases any held seats.
- **MongoDB design.** Documents keep small numeric ids (from a `counters` collection) so the API is stable. Uniqueness is enforced by indexes: emails, case-insensitive event codes, ticket codes, and one active waitlist place per user and event. Seat and wallet changes are atomic conditional updates, and multi-step operations (book + pay, cancel + refund + relay seats, deleting a user or event) run in transactions whose session is carried via `AsyncLocalStorage`, so services can nest them.
- **Seat Relay fairness.** Freed seats go to the earliest waitlister whose party fits, are held for 30 minutes, and relay onwards on expiry or leave. Held seats are excluded from `seatsAvailable`. A user can hold one active place per event (partial unique index). Joining is refused while enough seats are publicly available.
- **Check-in.** Codes are normalised (case, spaces, dashes, optional prefix) and validated against the code alphabet. Each ticket is admitted once, between 6h before and 12h after the start. Cancelled tickets are refused, and checked-in bookings can't be cancelled.
- **Stub Wall.** "Attended" means a confirmed booking whose event has started. The favourite category is the most attended, with ties going to the most recent.
- **Testable time.** Services take a `now()` function, so tests can move the clock to check the "already started" rules.
- **Security basics.** Passwords are hashed with bcrypt. Login uses one generic message for unknown email and wrong password. Users are re-loaded on each request, so deleted accounts lose access immediately. The server refuses to start in production without `JWT_SECRET`. All SQL is parameterised, and LIKE wildcards in search input are escaped.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/00-login.jpg) **Login** | ![Dashboard](docs/screenshots/01-dashboard-admin.jpg) **Events dashboard (admin view)** |
| ![Booking dialog](docs/screenshots/02-booking-dialog.jpg) **Choosing tickets** | ![Sold out](docs/screenshots/03-sold-out.jpg) **Sold-out event: Book disabled** |
| ![My bookings](docs/screenshots/04-my-bookings.jpg) **My bookings** | ![New event](docs/screenshots/05-admin-new-event.jpg) **Admin: new event** |
| ![In line](docs/screenshots/08-seat-relay-in-line.jpg) **Seat Relay: in line** | ![Mobile](docs/screenshots/12-mobile.jpg) **Phone layout with bottom tabs** |

## My AI Usage

<!-- TODO(author): review and personalise this section; it must reflect your own experience. -->

### Tools used

- **Claude Code (Anthropic Claude Opus 5.5)**, used as a pair-programmer in the terminal / desktop app.

### How I used it

- **Planning:** I gave Claude the kata brief and discussed the architecture: the stack choice, the routes → services → repositories layering, money stored in cents, and the injectable clock for time-based rules.
- **Writing tests first:** for each feature (auth, event management, search, bookings, config) Claude drafted the failing spec, which was committed as the *red* step before any implementation existed.
- **Implementation:** Claude then wrote the code to make each suite pass (the *green* commit), followed by separate *refactor* commits where useful.
- **Product features:** I asked Claude to propose and build distinctive, non-AI features. It suggested and implemented Seat Relay, digital tickets with Door check-in, and the Stub Wall, each following the same test-first cycle.
- **Frontend:** Claude built the React components and pages and their Testing Library specs, then checked the running app in a browser, including at phone width, and fixed layout issues it found.
- **Docs:** this README draft and the test-report script.

Every commit where AI helped carries a `Co-Authored-By` trailer, and the full chat history is in [`prompts/`](prompts/).

### Reflection

<!-- TODO(author): replace with your own reflection, e.g. what you reviewed or changed by hand,
     where the AI was most and least helpful, and what you'd do differently. -->

_To be written by the author._
