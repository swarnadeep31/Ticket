# Test Report

Generated on 2026-12-11 08:49 UTC by `scripts/test-report.sh`.

## Backend (bun test)

```text
bun test v1.4.5 (a7733435c)
----------------------------------------|---------|---------|-------------------
File                                    | % Funcs | % Lines | Uncovered Line #s
----------------------------------------|---------|---------|-------------------
All files                               |   98.71 |   99.08 |
 src/app.ts                             |   75.00 |  100.00 | 
 src/config.ts                          |  100.00 |  100.00 | 
 src/db/database.ts                     |  100.00 |   91.18 | 32-34
 src/db/migrations.ts                   |  100.00 |  100.00 | 
 src/errors.ts                          |  100.00 |  100.00 | 
 src/middleware/auth.ts                 |  100.00 |  100.00 | 
 src/middleware/errorHandler.ts         |  100.00 |   83.33 | 18-19
 src/money.ts                           |  100.00 |  100.00 | 
 src/repositories/bookingRepository.ts  |  100.00 |   96.05 | 106-108
 src/repositories/eventRepository.ts    |   86.36 |  100.00 | 
 src/repositories/userRepository.ts     |  100.00 |  100.00 | 
 src/repositories/waitlistRepository.ts |  100.00 |  100.00 | 
 src/routes/authRoutes.ts               |  100.00 |  100.00 | 
 src/routes/bookingRoutes.ts            |  100.00 |  100.00 | 
 src/routes/checkInRoutes.ts            |  100.00 |  100.00 | 
 src/routes/eventRoutes.ts              |  100.00 |  100.00 | 
 src/routes/meRoutes.ts                 |  100.00 |  100.00 | 
 src/routes/waitlistRoutes.ts           |  100.00 |  100.00 | 
 src/services/authService.ts            |  100.00 |  100.00 | 
 src/services/badges.ts                 |  100.00 |  100.00 | 
 src/services/bookingService.ts         |   93.33 |   98.61 | 51
 src/services/checkInService.ts         |  100.00 |  100.00 | 
 src/services/eventService.ts           |  100.00 |  100.00 | 
 src/services/passwordHasher.ts         |  100.00 |  100.00 | 
 src/services/stubWallService.ts        |  100.00 |  100.00 | 
 src/services/ticketCode.ts             |  100.00 |  100.00 | 
 src/services/tokenService.ts           |  100.00 |  100.00 | 
 src/services/waitlistService.ts        |  100.00 |  100.00 | 
 src/validation/authSchemas.ts          |  100.00 |  100.00 | 
 src/validation/bookingSchemas.ts       |  100.00 |  100.00 | 
 src/validation/checkInSchemas.ts       |  100.00 |  100.00 | 
 src/validation/eventSchemas.ts         |  100.00 |   98.68 | 51
 src/validation/validate.ts             |  100.00 |  100.00 | 
 tests/helpers/fixtures.ts              |  100.00 |  100.00 | 
 tests/helpers/testApp.ts               |  100.00 |  100.00 | 
----------------------------------------|---------|---------|-------------------
 152 pass
 0 fail
 255 expect() calls
Ran 152 tests across 9 files. [3.49s]
```

## Frontend (Vitest, run via bun)

```text
 ✓ src/api/client.test.ts > apiRequest > sends JSON with the bearer token and parses the response 10ms
 ✓ src/api/client.test.ts > apiRequest > returns undefined for 204 responses 2ms
 ✓ src/api/client.test.ts > apiRequest > throws an ApiError carrying the server message and status 2ms
 ✓ src/api/client.test.ts > apiRequest > exposes structured error details when the server sends them 1ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > shows the ticket code with a scannable QR code 149ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > offers to add the event to a calendar 75ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > announces held seats with a countdown 43ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > starts at one ticket and shows the running total 172ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > does not allow going above the seats available or below one 37ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > shows when the ticket was admitted at the door 23ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > marks cancelled tickets as void 20ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows the key event details 156ms
 ✓ src/components/EventCard.test.tsx > EventCard > calls onBook when Book is clicked 48ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event is sold out 12ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event has already started 14ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > claims the seats 169ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > renders nothing when there are no offers 5ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > lets people join the waitlist for a sold-out event 191ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > shows the place in line and lets the user leave 51ms
 ✓ src/components/WaitlistDialog.test.tsx > WaitlistDialog > explains the seat hold and joins with the chosen party size 252ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > flags typed values outside the allowed range and blocks submission 68ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > confirms with the chosen ticket count 85ms
 ✓ src/App.test.tsx > App routing > sends signed-out visitors to the login page 186ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows admin actions only to admins 54ms
 ✓ src/components/WaitlistDialog.test.tsx > WaitlistDialog > shows the server error 49ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > invites the user to claim seats being held for them 37ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > offers no waitlist once the event has started 13ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > lists bookings and offers Cancel only where allowed 211ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > shows the server error if booking fails 53ms
 ✓ src/App.test.tsx > App routing > logs the user out when the API rejects their token 109ms
 ✓ src/pages/StubWallPage.test.tsx > StubWallPage > shows lifetime stats, badges and collected stubs 240ms
 ✓ src/pages/StubWallPage.test.tsx > StubWallPage > encourages people with an empty wall 24ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > cancels a booking after confirmation and updates its status 127ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows an empty state when there are no bookings 16ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lists upcoming events from the API 257ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > admits a ticket, names the holder and shows live attendance 369ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > shows why a ticket was refused, with the first scan in local time 83ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > joins the line for a sold-out event and shows the place in line 358ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > offers the waitlist from the booking dialog when a party needs more seats 73ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > keeps a log of recent scans 53ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > logs in, stores the session and goes to the home page 491ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > registers and signs the user in 491ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > leaves the line from the event card 45ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > claims held seats from My bookings and refreshes the list 28ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > opens the digital ticket from My bookings 30ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > shows the error returned by the server 158ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > claims from the banner on any page and goes to My bookings 54ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > keeps regular users out of the Door page 21ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > checks password length before calling the API 150ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > shows a duplicate email error from the server 142ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > queries the search endpoint with the active filters 434ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > books tickets and updates the remaining seats 78ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows an error with a retry option when loading fails 16ms
 ✓ src/lib/calendar.test.ts > buildIcs > produces a single VEVENT with UTC times and a default two-hour duration 2ms
 ✓ src/lib/calendar.test.ts > buildIcs > escapes commas, semicolons and newlines as RFC 5545 requires 0ms
 ✓ src/lib/calendar.test.ts > downloadIcs > downloads the calendar file through a temporary link 4ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > detects sold-out events 2ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > treats an event starting exactly now as started 0ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > explains why an event cannot be booked, preferring "started" 0ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > hides admin controls from regular users 16ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > creates an event 205ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > shows the server error when the event code is taken 41ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > adds seats to an event 39ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > deletes an event after confirmation 36ms
 Test Files  17 passed (17)
      Tests  64 passed (64)
   Start at  14:19:28
   Duration  2.68s (environment 51%, tests 25%, setup 12%, import 7%, worker 3%, transform 2%)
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

