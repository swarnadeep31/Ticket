# Test Report

Generated on 2026-12-11 06:03 UTC by `scripts/test-report.sh`.

## Backend

```text
 ✓ tests/badges.test.ts > evaluateBadges > returns every badge, unearned, for a newcomer 4ms
 ✓ tests/badges.test.ts > evaluateBadges > awards Opening Night for the first event 3ms
 ✓ tests/badges.test.ts > evaluateBadges > tracks progress towards Regular (5 events) 1ms
 ✓ tests/badges.test.ts > evaluateBadges > counts distinct categories for Genre Hopper 1ms
 ✓ tests/badges.test.ts > evaluateBadges > counts distinct venues, ignoring case, for Venue Hopper 1ms
 ✓ tests/badges.test.ts > evaluateBadges > awards Bring the Crew for a single booking of 4+ tickets 0ms
 ✓ tests/badges.test.ts > evaluateBadges > awards Early Bird for booking 30+ days ahead 0ms
 ✓ tests/badges.test.ts > evaluateBadges > awards Culture Vulture for two theatre nights 0ms
 ✓ tests/badges.test.ts > evaluateBadges > awards Scanned In for three door check-ins 0ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > reports health without authentication 33ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > answers unknown routes with a JSON 404 6ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > answers malformed JSON with 400 9ms
 ✓ tests/infrastructure.test.ts > HTTP plumbing > rejects a non-Bearer authorization header with 401 4ms
 ✓ tests/infrastructure.test.ts > database > persists data to a file and can be reopened without re-running migrations 3ms
 ✓ tests/infrastructure.test.ts > money > converts between decimal amounts and integer cents without drift 0ms
 ✓ tests/infrastructure.test.ts > loadConfig > applies sensible defaults for development 1ms
 ✓ tests/infrastructure.test.ts > loadConfig > reads values from the environment 0ms
 ✓ tests/infrastructure.test.ts > loadConfig > refuses to start in production without a JWT secret 1ms
 ✓ tests/auth.test.ts > POST /api/auth/register > creates a user and returns it without the password 122ms
 ✓ tests/auth.test.ts > POST /api/auth/register > normalises the email to lower case 78ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > returns all upcoming events when no filters are given 217ms
 ✓ tests/auth.test.ts > POST /api/auth/register > never registers an admin, even if a role is supplied 83ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects a duplicate email with 409 80ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects missing name with 400 5ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects invalid email with 400 3ms
 ✓ tests/auth.test.ts > POST /api/auth/register > rejects short password with 400 4ms
 ✓ tests/stubWall.test.ts > GET /api/me/stubs (Stub Wall) > starts empty, with every badge still to earn 353ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > ticket codes > gives every booking a readable ticket code 357ms
 ✓ tests/events.test.ts > Events API > authentication > rejects requests without a token with 401 366ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > matches name as a case-insensitive substring 161ms
 ✓ tests/auth.test.ts > POST /api/auth/login > returns a signed JWT carrying the user id and role 150ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > creates a confirmed booking and decreases seats by the ticket count 504ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > matches venue as a case-insensitive substring 154ms
 ✓ tests/auth.test.ts > POST /api/auth/login > is case-insensitive on email 152ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > refuses to waitlist when enough seats are available to book directly 653ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > ticket codes > never repeats a ticket code 326ms
 ✓ tests/stubWall.test.ts > GET /api/me/stubs (Stub Wall) > turns past confirmed bookings into stubs with stats and badges 334ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > filters by exact category 160ms
 ✓ tests/events.test.ts > Events API > authentication > rejects a tampered token with 401 318ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects a wrong password with 401 and a generic message 150ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > filters by an inclusive date range 158ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects an unknown email with the same generic message 79ms
 ✓ tests/auth.test.ts > POST /api/auth/login > rejects a malformed body with 400 75ms
 ✓ tests/stubWall.test.ts > GET /api/me/stubs (Stub Wall) > requires authentication 300ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > allows booking every remaining seat 458ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > ticket codes > shows the code in My bookings 306ms
 ✓ tests/events.test.ts > Events API > authentication > rejects a token for a user that no longer exists with 401 319ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > filters by an inclusive price range 191ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > combines filters with AND 164ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > adds the user to the line when the event is sold out 592ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > admits a valid ticket inside the check-in window and names the holder 299ms
 ✓ tests/events.test.ts > Events API > POST /api/events > lets an admin create an event 315ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > treats SQL wildcard characters literally 149ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > locks in the ticket price at the time of booking 445ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > excludes events that have already started 156ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > accepts codes typed in lower case or without dashes 297ms
 ✓ tests/events.test.ts > Events API > POST /api/events > forbids regular users with 403 311ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects unknown category with 400 150ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects non-numeric price with 400 159ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a zero ticket count with 400 and leaves seats unchanged 445ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > allows joining when the party is larger than the seats left 615ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > refuses to admit the same ticket twice 310ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects a duplicate event code with 409 318ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects invalid date with 400 157ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects min price above max price with 400 155ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > refuses cancelled bookings 323ms
 ✓ tests/events.test.ts > Events API > POST /api/events > treats event codes case-insensitively 322ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a negative ticket count with 400 and leaves seats unchanged 455ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > rejects from date after to date with 400 192ms
 ✓ tests/eventSearch.test.ts > GET /api/events/search > requires authentication 157ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > numbers people in the order they joined 620ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > does not open the doors more than 6 hours early 313ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects events dated in the past 321ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a fractional ticket count with 400 and leaves seats unchanged 446ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > closes check-in 12 hours after the start 311ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects unknown category with 400 322ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > lists the caller’s active entries with the event summary 617ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > returns 404 for a code that matches no ticket 296ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a a string ticket count with 400 and leaves seats unchanged 448ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects negative price with 400 335ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > rejects a malformed code (undefined) with 400 350ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects price with more than two decimals with 400 325ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects a missing ticket count with 400 and leaves seats unchanged 457ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > rejects joining the same line twice with 409 608ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > rejects a malformed code () with 400 296ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects fractional seats with 400 332ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > rejects a malformed code (hello) with 400 306ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects more tickets than seats available with 400 and leaves seats unchanged 450ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects negative seats with 400 337ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > rejects joining once the event has started 597ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > rejects a malformed code (STB-1111-0000) with 400 314ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects booking a sold-out event 465ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects empty name with 400 329ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > POST /api/check-in > is for admins only 304ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > rejects an invalid party size (0) with 400 594ms
 ✓ tests/events.test.ts > Events API > POST /api/events > rejects invalid date with 400 357ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > stops a checked-in booking from being cancelled 310ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > rejects booking an event that has already started 466ms
 ✓ tests/events.test.ts > Events API > GET /api/events > lists only upcoming events, soonest first 348ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > GET /api/events/:id/attendance > reports tickets booked versus admitted, ignoring cancellations 328ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > returns 404 for an unknown event 459ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > rejects an invalid party size (1.5) with 400 622ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > GET /api/events/:id/attendance > is for admins only 299ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > lets an admin update event details 330ms
 ✓ tests/checkIn.test.ts > Digital stubs and door check-in > GET /api/events/:id/attendance > returns 404 for an unknown event 334ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > allows keeping the same code 317ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/book > requires authentication 458ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > rejects an invalid party size (2) with 400 611ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects changing the code to one used by another event 332ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > lets an admin add seats 454ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > returns 404 for an unknown event 327ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > rejects an invalid party size (undefined) with 400 609ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > reopens a sold-out event for booking 458ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > rejects an empty update with 400 323ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > does not allow seats to be changed directly 325ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects 0 seats with 400 449ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > joining > returns 404 for an unknown event 607ms
 ✓ tests/events.test.ts > Events API > PUT /api/events/:id > forbids regular users with 403 329ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects -5 seats with 400 456ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > lets an admin delete an event 327ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > leaving > removes the entry and moves everyone behind up 611ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > returns 404 for an unknown event 326ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects 2.5 seats with 400 451ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > returns 400 for a non-numeric id 328ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > leaving > returns 404 when the user is not on the waitlist 602ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects ten seats with 400 456ms
 ✓ tests/events.test.ts > Events API > DELETE /api/events/:id > forbids regular users with 403 324ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > rejects undefined seats with 400 455ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > releasing seats > holds freed seats for the first person in line 600ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > forbids regular users with 403 466ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > releasing seats > offers to the earliest waitlister whose party fits 600ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/events/:id/add-seats > returns 404 for an unknown event 458ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > releasing seats > relays seats added by an admin to the waitlist 601ms
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > returns only the caller's bookings, newest first, with event details 469ms
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > returns an empty list when the user has no bookings 445ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > releasing seats > stops others from booking held seats 625ms
 ✓ tests/bookings.test.ts > Bookings > GET /api/bookings/me > marks bookings as not cancellable once the event has started 451ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > releasing seats > makes no offers once the event has started 634ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event 471ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > turns the held seats into a confirmed booking 617ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > forbids cancelling someone else's booking 449ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > does not let an admin cancel on behalf of a user 438ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > forbids claiming someone else's offer 618ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling twice with 409 and does not return seats again 439ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > returns 404 for an unknown entry 627ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling after the event has started 438ms
 ✓ tests/bookings.test.ts > Bookings > POST /api/bookings/:id/cancel > returns 404 for an unknown booking 438ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > rejects a claim after the hold expires and returns the seats 631ms
 ✓ tests/bookings.test.ts > Bookings > removes bookings when their event is deleted 459ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > passes an expired hold on to the next person in line 610ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > releases held seats to the next person when the holder leaves 596ms
 ✓ tests/waitlist.test.ts > Seat Relay waitlist > claiming an offer > cannot be claimed twice 594ms
 Test Files  9 passed (9)
      Tests  152 passed (152)
   Start at  11:33:39
   Duration  16.53s (tests 95%, import 4%, transform 1%)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.41 |    93.62 |    97.6 |   97.82 |                   
 src               |   97.91 |    88.88 |    92.3 |   97.82 |                   
  app.ts           |   96.66 |    33.33 |      75 |   96.66 | 41                
 src/db            |      92 |      100 |     100 |   91.66 |                   
  database.ts      |   91.66 |      100 |     100 |    91.3 | 33-34             
 src/middleware    |   89.28 |    88.88 |     100 |   91.66 |                   
  auth.ts          |   94.11 |    91.66 |     100 |     100 | 42                
  errorHandler.ts  |   81.81 |    83.33 |     100 |   81.81 | 18-19             
 src/repositories  |   94.39 |    87.17 |   93.75 |   94.31 |                   
  ...Repository.ts |    87.5 |       50 |     100 |   90.47 | 107-108           
  ...Repository.ts |   94.44 |       95 |   86.36 |   92.68 | 69-71             
 src/services      |   99.23 |    98.09 |   98.93 |   99.54 |                   
  ...ingService.ts |      98 |    95.83 |   93.33 |   97.77 | 51                
  eventService.ts  |   95.83 |    92.85 |     100 |     100 | 39                
 src/validation    |   97.77 |       90 |     100 |     100 |                   
  eventSchemas.ts  |   96.29 |    85.71 |     100 |     100 | 49-74             
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 97.41% ( 566/581 )
Branches     : 93.62% ( 191/204 )
Functions    : 97.6% ( 204/209 )
Lines        : 97.82% ( 495/506 )
================================================================================
```

## Frontend

```text
 ✓ src/api/client.test.ts > apiRequest > sends JSON with the bearer token and parses the response 15ms
 ✓ src/api/client.test.ts > apiRequest > returns undefined for 204 responses 2ms
 ✓ src/api/client.test.ts > apiRequest > throws an ApiError carrying the server message and status 3ms
 ✓ src/api/client.test.ts > apiRequest > exposes structured error details when the server sends them 2ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > lets people join the waitlist for a sold-out event 258ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > announces held seats with a countdown 65ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows the key event details 235ms
 ✓ src/components/EventCard.test.tsx > EventCard > calls onBook when Book is clicked 84ms
 ✓ src/components/WaitlistDialog.test.tsx > WaitlistDialog > explains the seat hold and joins with the chosen party size 333ms
 ✓ src/components/WaitlistDialog.test.tsx > WaitlistDialog > shows the server error 82ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > shows the place in line and lets the user leave 65ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > invites the user to claim seats being held for them 40ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > offers no waitlist once the event has started 16ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > shows the ticket code with a scannable QR code 225ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > claims the seats 291ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > starts at one ticket and shows the running total 341ms
 ✓ src/pages/StubWallPage.test.tsx > StubWallPage > shows lifetime stats, badges and collected stubs 337ms
 ✓ src/pages/StubWallPage.test.tsx > StubWallPage > encourages people with an empty wall 43ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event is sold out 33ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event has already started 22ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > renders nothing when there are no offers 15ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > lists bookings and offers Cancel only where allowed 305ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows admin actions only to admins 87ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lists upcoming events from the API 349ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > does not allow going above the seats available or below one 86ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > offers to add the event to a calendar 109ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > shows when the ticket was admitted at the door 33ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > marks cancelled tickets as void 38ms
 ✓ src/App.test.tsx > App routing > sends signed-out visitors to the login page 298ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > cancels a booking after confirmation and updates its status 221ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > flags typed values outside the allowed range and blocks submission 132ms
 ✓ src/App.test.tsx > App routing > logs the user out when the API rejects their token 183ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows an empty state when there are no bookings 44ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > confirms with the chosen ticket count 110ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > shows the server error if booking fails 46ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > admits a ticket, names the holder and shows live attendance 608ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > joins the line for a sold-out event and shows the place in line 582ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > offers the waitlist from the booking dialog when a party needs more seats 111ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > leaves the line from the event card 57ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > shows why a ticket was refused, with the first scan in local time 111ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > keeps a log of recent scans 84ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > logs in, stores the session and goes to the home page 785ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > registers and signs the user in 809ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > claims held seats from My bookings and refreshes the list 33ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > opens the digital ticket from My bookings 34ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > shows the error returned by the server 177ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > claims from the banner on any page and goes to My bookings 69ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > keeps regular users out of the Door page 37ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > queries the search endpoint with the active filters 562ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > checks password length before calling the API 181ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > books tickets and updates the remaining seats 104ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows an error with a retry option when loading fails 19ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > hides admin controls from regular users 33ms
 ✓ src/lib/calendar.test.ts > buildIcs > produces a single VEVENT with UTC times and a default two-hour duration 4ms
 ✓ src/lib/calendar.test.ts > buildIcs > escapes commas, semicolons and newlines as RFC 5545 requires 0ms
 ✓ src/lib/calendar.test.ts > downloadIcs > downloads the calendar file through a temporary link 9ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > shows a duplicate email error from the server 190ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > detects sold-out events 2ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > treats an event starting exactly now as started 1ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > explains why an event cannot be booked, preferring "started" 0ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > creates an event 288ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > shows the server error when the event code is taken 48ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > adds seats to an event 45ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > deletes an event after confirmation 46ms
 Test Files  17 passed (17)
      Tests  64 passed (64)
   Start at  11:33:57
   Duration  3.53s (environment 46%, tests 27%, setup 11%, import 7%, worker 5%, transform 3%)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   88.87 |    86.54 |   85.24 |   91.15 |                   
 src/api           |   98.11 |    95.45 |   95.83 |     100 |                   
  client.ts        |   95.83 |       95 |      75 |     100 | 52                
 src/auth          |    93.1 |       90 |     100 |      96 |                   
  AuthContext.tsx  |    93.1 |       90 |     100 |      96 | 25                
 src/components    |   80.76 |    86.41 |   76.66 |   83.33 |                   
  ...atsDialog.tsx |   76.47 |    83.33 |   66.66 |   81.25 | 28-29,37          
  ...ingDialog.tsx |    90.9 |    92.59 |   83.33 |      95 | 45                
  ...raScanner.tsx |    7.69 |     12.5 |       0 |    8.69 | 18-50             
  ...irmDialog.tsx |   81.81 |       80 |     100 |   81.81 | 25-26             
  EventCard.tsx    |     100 |       96 |     100 |     100 | 124               
  EventFilters.tsx |      80 |       95 |      75 |   71.42 | 32,70             
  ...ormDialog.tsx |   95.23 |    96.42 |     100 |     100 | 34                
  Layout.tsx       |   86.95 |    81.81 |      90 |   86.36 | 55,87-88          
  Modal.tsx        |     100 |    66.66 |     100 |     100 | 19-30             
  RouteGuards.tsx  |     100 |    66.66 |     100 |     100 | 16-22             
  ...ferBanner.tsx |     100 |     90.9 |     100 |     100 | 37                
  TicketDialog.tsx |   83.33 |    85.71 |   66.66 |   83.33 | 19,26             
  Toast.tsx        |   78.57 |    66.66 |   55.55 |     100 | 30                
  ...istDialog.tsx |   89.47 |      100 |   71.42 |   94.11 | 52                
 src/hooks         |   93.33 |      100 |   88.88 |     100 |                   
  useNow.ts        |    87.5 |      100 |      80 |     100 |                   
 src/lib           |     100 |     90.9 |     100 |     100 |                   
  countdown.ts     |     100 |       50 |     100 |     100 | 7                 
 src/pages         |    90.9 |    85.09 |   84.52 |   93.29 |                   
  DoorPage.tsx     |      86 |       80 |   69.23 |   88.63 | 24,76-77,107-113  
  EventsPage.tsx   |   92.42 |       90 |      90 |    93.1 | 64,73,130,160     
  ...kingsPage.tsx |   84.61 |    80.85 |   76.19 |   88.57 | 30,57,64,97       
  StubWallPage.tsx |    90.9 |    85.18 |   88.88 |     100 | 31,46,75,108      
 src/waitlist      |   96.55 |       75 |     100 |     100 |                   
  ...stContext.tsx |   96.55 |       75 |     100 |     100 | 69                
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 88.87% ( 559/629 )
Branches     : 86.54% ( 341/394 )
Functions    : 85.24% ( 208/244 )
Lines        : 91.15% ( 505/554 )
================================================================================
```

