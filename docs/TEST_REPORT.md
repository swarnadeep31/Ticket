# Test Report

Generated on 2026-12-11 02:46 UTC by `scripts/test-report.sh`.

## Backend

```text
 ✓ tests/infrastructure.test.ts > HTTP plumbing > reports health without authentication 27ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > answers unknown routes with a JSON 404 4ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > answers malformed JSON with 400 7ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > rejects a non-Bearer authorization header with 401 2ms
 ✓ tests/infrastructure.test.ts > database > persists data to a file and can be reopened without re-running migrations 1ms
 ✓ tests/infrastructure.test.ts > money > converts between decimal amounts and integer cents without drift 0ms
 ✓ tests/infrastructure.test.ts > loadConfig > applies sensible defaults for development 1ms
 ✓ tests/infrastructure.test.ts > loadConfig > reads values from the environment 0ms
 ✓ tests/infrastructure.test.ts > loadConfig > refuses to start in production without a JWT secret 1ms
 ✓ tests/auth.test.ts > POST /api/auth/register > creates a user and returns it without the password 109ms
 ✓ tests/auth.test.ts > POST /api/auth/register > normalises the email to lower case 74ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > returns all upcoming events when no filters are given 191ms
 ✓ tests/auth.test.ts > POST /api/auth/register > never registers an admin, even if a role is supplied 71ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a duplicate email with 409 73ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects missing name with 400 3ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects invalid email with 400 2ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects short password with 400 2ms
 ✓ tests/events.test.ts > Events API > authentication > rejects requests without a token with 401 322ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > matches name as a case-insensitive substring 147ms
 ✓ tests/auth.test.ts > POST /api/auth/login > returns a signed JWT carrying the user id and role 142ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > creates a confirmed booking and decreases seats by the ticket count 468ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > matches venue as a case-insensitive substring 144ms
 ✓ tests/auth.test.ts > POST /api/auth/login > is case-insensitive on email 140ms
 ✓ tests/events.test.ts > Events API > authentication > rejects a tampered token with 401 285ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > filters by exact category 144ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects a wrong password with 401 and a generic message 149ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > filters by an inclusive date range 173ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects an unknown email with the same generic message 84ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects a malformed body with 400 73ms
 ✓ tests/events.test.ts > Events API > authentication > rejects a token for a user that no longer exists with 401 297ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > allows booking every remaining seat 454ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > filters by an inclusive price range 154ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > combines filters with AND 145ms
 ✓ tests/events.test.ts > Events API > POST /api/events > lets an admin create an event 283ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > treats SQL wildcard characters literally 143ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > excludes events that have already started 143ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > locks in the ticket price at the time of booking 479ms
 ✓ tests/events.test.ts > Events API > POST /api/events > forbids regular users with 403 287ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects unknown category with 400 152ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects non-numeric price with 400 142ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects a duplicate event code with 409 292ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects invalid date with 400 144ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a zero ticket count with 400 and leaves seats unchanged 420ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects min price above max price with 400 143ms
 ✓ tests/events.test.ts > Events API > POST /api/events > treats event codes case-insensitively 279ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects from date after to date with 400 142ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > requires authentication 141ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a negative ticket count with 400 and leaves seats unchanged 420ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects events dated in the past 280ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects unknown category with 400 273ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a fractional ticket count with 400 and leaves seats unchanged 419ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects negative price with 400 271ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a a string ticket count with 400 and leaves seats unchanged 410ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects price with more than two decimals with 400 272ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects fractional seats with 400 273ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a missing ticket count with 400 and leaves seats unchanged 422ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects negative seats with 400 273ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects more tickets than seats available with 400 and leaves seats unchanged 410ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects empty name with 400 277ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects invalid date with 400 284ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects booking a sold-out event 410ms
 ✓ tests/events.test.ts > Events API > GET /api/events > lists only upcoming events, soonest first 276ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects booking an event that has already started 412ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > lets an admin update event details 276ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > allows keeping the same code 283ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > returns 404 for an unknown event 410ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects changing the code to one used by another event 284ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > requires authentication 408ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > returns 404 for an unknown event 284ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > lets an admin add seats 415ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects an empty update with 400 298ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > does not allow seats to be changed directly 309ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > reopens a sold-out event for booking 412ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > forbids regular users with 403 296ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects 0 seats with 400 410ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > lets an admin delete an event 304ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > returns 404 for an unknown event 292ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects -5 seats with 400 414ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > returns 400 for a non-numeric id 291ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > forbids regular users with 403 282ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects 2.5 seats with 400 429ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects ten seats with 400 427ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects undefined seats with 400 426ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > forbids regular users with 403 418ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > returns 404 for an unknown event 425ms
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > returns only the caller's bookings, newest first, with event details 420ms
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > returns an empty list when the user has no bookings 418ms
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > marks bookings as not cancellable once the event has started 434ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event 453ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > forbids cancelling someone else's booking 441ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > does not let an admin cancel on behalf of a user 429ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling twice with 409 and does not return seats again 433ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling after the event has started 424ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > returns 404 for an unknown booking 430ms
 ✓ tests/bookings.test.ts > Bookings > removes bookings when their event is deleted 427ms
 Test Files  5 passed (5)
      Tests  95 passed (95)
   Start at  08:16:53
   Duration  13.99s (tests 96%, import 3%, transform 1%)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.37 |    92.68 |   96.55 |   96.94 |                   
 src               |   97.22 |    88.88 |   91.66 |   97.05 |                   
  app.ts           |   94.73 |    33.33 |   66.66 |   94.73 | 34                
 src/db            |      92 |      100 |     100 |   91.66 |                   
  database.ts      |   91.66 |      100 |     100 |    91.3 | 33-34             
 src/middleware    |   89.28 |     87.5 |     100 |   91.66 |                   
  auth.ts          |   94.11 |    91.66 |     100 |     100 | 42                
  errorHandler.ts  |   81.81 |       75 |     100 |   81.81 | 18-19             
 src/repositories  |      96 |    96.15 |    90.9 |      95 |                   
  ...Repository.ts |   94.44 |       95 |   86.36 |   92.68 | 69-71             
 src/services      |   97.75 |    95.12 |     100 |   98.75 |                   
  ...ingService.ts |    97.5 |       95 |     100 |   97.29 | 40                
  eventService.ts  |   95.83 |    92.85 |     100 |     100 | 39                
 src/validation    |   97.43 |    88.88 |     100 |     100 |                   
  eventSchemas.ts  |   96.29 |    85.71 |     100 |     100 | 49-74             
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 96.37% ( 319/331 )
Branches     : 92.68% ( 114/123 )
Functions    : 96.55% ( 112/116 )
Lines        : 96.94% ( 286/295 )
================================================================================
```

## Frontend

```text
 ✓ src/api/client.test.ts > apiRequest > sends JSON with the bearer token and parses the response 13ms
 ✓ src/api/client.test.ts > apiRequest > returns undefined for 204 responses 3ms
 ✓ src/api/client.test.ts > apiRequest > throws an ApiError carrying the server message and status 2ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > detects sold-out events 4ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > treats an event starting exactly now as started 1ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > explains why an event cannot be booked, preferring "started" 0ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows the key event details 96ms
 ✓ src/components/EventCard.test.tsx > EventCard > calls onBook when Book is clicked 33ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event is sold out 9ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event has already started 6ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows admin actions only to admins 28ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > starts at one ticket and shows the running total 137ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > does not allow going above the seats available or below one 30ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > lists bookings and offers Cancel only where allowed 123ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > cancels a booking after confirmation and updates its status 71ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows an empty state when there are no bookings 12ms
 ✓ src/App.test.tsx > App routing > sends signed-out visitors to the login page 133ms
 ✓ src/App.test.tsx > App routing > logs the user out when the API rejects their token 52ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > flags typed values outside the allowed range and blocks submission 44ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > confirms with the chosen ticket count 50ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > shows the server error if booking fails 34ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lists upcoming events from the API 162ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > logs in, stores the session and goes to the home page 325ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > registers and signs the user in 339ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > shows the error returned by the server 137ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > checks password length before calling the API 152ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > shows a duplicate email error from the server 163ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > queries the search endpoint with the active filters 415ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > books tickets and updates the remaining seats 80ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows an error with a retry option when loading fails 14ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > hides admin controls from regular users 16ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > creates an event 237ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > shows the server error when the event code is taken 44ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > adds seats to an event 40ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > deletes an event after confirmation 42ms
 Test Files  9 passed (9)
      Tests  35 passed (35)
   Start at  08:17:07
   Duration  2.49s (environment 51%, tests 24%, setup 12%, import 7%, worker 4%, transform 2%)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   93.64 |     91.8 |   92.95 |   95.54 |                   
 src/api           |   95.23 |    95.45 |   94.11 |   97.29 |                   
  client.ts        |    91.3 |       95 |      75 |   94.44 | 41                
 src/auth          |    93.1 |       90 |     100 |      96 |                   
  AuthContext.tsx  |    93.1 |       90 |     100 |      96 | 25                
 src/components    |   88.05 |    90.62 |    84.9 |   91.52 |                   
  ...atsDialog.tsx |   76.47 |    83.33 |   66.66 |   81.25 | 28-29,37          
  ...ingDialog.tsx |    90.9 |       92 |   83.33 |      95 | 43                
  ...irmDialog.tsx |   81.81 |       80 |     100 |   81.81 | 25-26             
  EventFilters.tsx |      80 |       95 |      75 |   71.42 | 32,70             
  ...ormDialog.tsx |   95.23 |    96.42 |     100 |     100 | 34                
  Layout.tsx       |      75 |    85.71 |      75 |      75 | 43-44             
  Modal.tsx        |     100 |    66.66 |     100 |     100 | 19-30             
  RouteGuards.tsx  |     100 |       75 |     100 |     100 | 16                
  Toast.tsx        |   78.57 |    66.66 |   66.66 |     100 | 30                
 src/hooks         |   93.33 |      100 |   88.88 |     100 |                   
  useNow.ts        |    87.5 |      100 |      80 |     100 |                   
 src/pages         |   98.24 |     92.1 |     100 |   98.03 |                   
  EventsPage.tsx   |   97.82 |    91.66 |     100 |   97.56 | 121               
  ...kingsPage.tsx |      96 |    89.28 |     100 |   95.45 | 25                
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 93.64% ( 339/362 )
Branches     : 91.8% ( 224/244 )
Functions    : 92.95% ( 132/142 )
Lines        : 95.54% ( 300/314 )
================================================================================
```

