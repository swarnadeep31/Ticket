# Test Report

Generated on 2026-12-11 09:09 UTC by `scripts/test-report.sh`.

## Backend (bun test)

```text
bun test v1.4.5 (a7733435c)
----------------------------------------|---------|---------|-------------------
File                                    | % Funcs | % Lines | Uncovered Line #s
----------------------------------------|---------|---------|-------------------
All files                               |   99.00 |   99.04 |
 src/app.ts                             |   75.00 |  100.00 | 
 src/config.ts                          |  100.00 |  100.00 | 
 src/db/database.ts                     |  100.00 |   81.63 | 24,39-41,56-60
 src/db/migrations.ts                   |  100.00 |  100.00 | 
 src/errors.ts                          |  100.00 |  100.00 | 
 src/middleware/auth.ts                 |  100.00 |  100.00 | 
 src/middleware/errorHandler.ts         |  100.00 |   83.33 | 18-19
 src/money.ts                           |  100.00 |  100.00 | 
 src/repositories/bookingRepository.ts  |  100.00 |   96.30 | 106-108
 src/repositories/eventRepository.ts    |   87.50 |  100.00 | 
 src/repositories/userRepository.ts     |  100.00 |  100.00 | 
 src/repositories/waitlistRepository.ts |  100.00 |  100.00 | 
 src/repositories/walletRepository.ts   |  100.00 |  100.00 | 
 src/routes/adminRoutes.ts              |  100.00 |  100.00 | 
 src/routes/authRoutes.ts               |  100.00 |  100.00 | 
 src/routes/bookingRoutes.ts            |  100.00 |  100.00 | 
 src/routes/checkInRoutes.ts            |  100.00 |  100.00 | 
 src/routes/eventRoutes.ts              |  100.00 |  100.00 | 
 src/routes/meRoutes.ts                 |  100.00 |  100.00 | 
 src/routes/waitlistRoutes.ts           |  100.00 |  100.00 | 
 src/routes/walletRoutes.ts             |  100.00 |  100.00 | 
 src/services/adminService.ts           |  100.00 |   98.92 | 169
 src/services/authService.ts            |  100.00 |  100.00 | 
 src/services/badges.ts                 |  100.00 |  100.00 | 
 src/services/bookingService.ts         |   93.33 |   98.70 | 55
 src/services/checkInService.ts         |  100.00 |  100.00 | 
 src/services/eventService.ts           |  100.00 |  100.00 | 
 src/services/passwordHasher.ts         |  100.00 |  100.00 | 
 src/services/permissions.ts            |  100.00 |  100.00 | 
 src/services/profileService.ts         |  100.00 |  100.00 | 
 src/services/stubWallService.ts        |  100.00 |  100.00 | 
 src/services/ticketCode.ts             |  100.00 |  100.00 | 
 src/services/tokenService.ts           |  100.00 |  100.00 | 
 src/services/waitlistService.ts        |  100.00 |  100.00 | 
 src/services/walletService.ts          |  100.00 |  100.00 | 
 src/validation/authSchemas.ts          |  100.00 |  100.00 | 
 src/validation/bookingSchemas.ts       |  100.00 |  100.00 | 
 src/validation/checkInSchemas.ts       |  100.00 |  100.00 | 
 src/validation/eventSchemas.ts         |  100.00 |   98.68 | 51
 src/validation/preferenceSchemas.ts    |  100.00 |  100.00 | 
 src/validation/validate.ts             |  100.00 |  100.00 | 
 src/validation/walletSchemas.ts        |  100.00 |  100.00 | 
 tests/helpers/fixtures.ts              |  100.00 |  100.00 | 
 tests/helpers/testApp.ts               |  100.00 |  100.00 | 
----------------------------------------|---------|---------|-------------------
 202 pass
 0 fail
 366 expect() calls
Ran 202 tests across 14 files. [4.79s]
```

## Frontend (Vitest, run via bun)

```text
 ✓ src/pages/AdminPage.test.tsx > AdminPage > summarises the site 91ms
 ✓ src/components/PreferencePicker.test.tsx > PreferencePicker > cycles a category through like, dislike and no preference 185ms
 ✓ src/components/BookingDialogWallet.test.tsx > BookingDialog wallet payment > pays from the wallet and blocks totals the balance cannot cover 205ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > starts at one ticket and shows the running total 178ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > does not allow going above the seats available or below one 46ms
 ✓ src/pages/HostPage.test.tsx > HostPage > lists the host's events with sales 192ms
 ✓ src/pages/HostPage.test.tsx > HostPage > invites new hosts to create their first event 18ms
 ✓ src/pages/StubWallPage.test.tsx > StubWallPage > shows lifetime stats, badges and collected stubs 194ms
 ✓ src/pages/StubWallPage.test.tsx > StubWallPage > encourages people with an empty wall 25ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > lists bookings and offers Cancel only where allowed 179ms
 ✓ src/pages/WalletPage.test.tsx > WalletPage > shows the balance and every movement 182ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > flags typed values outside the allowed range and blocks submission 74ms
 ✓ src/pages/AdminPage.test.tsx > AdminPage > changes a user role 159ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > cancels a booking after confirmation and updates its status 125ms
 ✓ src/pages/MyBookingsPage.test.tsx > MyBookingsPage > shows an empty state when there are no bookings 19ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > lists upcoming events from the API 270ms
 ✓ src/pages/EventsPagePersonal.test.tsx > EventsPage personalisation > shows the wallet balance and events picked for the user 274ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > confirms with the chosen ticket count 96ms
 ✓ src/components/BookingDialog.test.tsx > BookingDialog > shows the server error if booking fails 45ms
 ✓ src/pages/WalletPage.test.tsx > WalletPage > adds demo money with one tap 116ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > admits a ticket, names the holder and shows live attendance 350ms
 ✓ src/pages/EventsPagePersonal.test.tsx > EventsPage personalisation > lets a host manage only the events they own 119ms
 ✓ src/pages/WalletPage.test.tsx > WalletPage > adds a custom amount 136ms
 ✓ src/pages/AdminPage.test.tsx > AdminPage > deletes a user after confirmation 170ms
 ✓ src/pages/AdminPage.test.tsx > AdminPage > shows every event and booking 117ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > joins the line for a sold-out event and shows the place in line 412ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > shows why a ticket was refused, with the first scan in local time 144ms
 ✓ src/pages/DoorPage.test.tsx > DoorPage > keeps a log of recent scans 116ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > logs in, stores the session and goes to the home page 571ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > offers the waitlist from the booking dialog when a party needs more seats 150ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > registers and signs the user in 674ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > leaves the line from the event card 105ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > claims held seats from My bookings and refreshes the list 49ms
 ✓ src/pages/RegisterAsHost.test.tsx > RegisterPage roles and preferences > sends the chosen role and liked/disliked categories 821ms
 ✓ src/pages/LoginPage.test.tsx > LoginPage > shows the error returned by the server 280ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > queries the search endpoint with the active filters 552ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > opens the digital ticket from My bookings 54ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > claims from the banner on any page and goes to My bookings 112ms
 ✓ src/pages/SeatRelayFlows.test.tsx > Seat Relay flows > keeps regular users out of the Door page 37ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > checks password length before calling the API 300ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > books tickets and updates the remaining seats 160ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > shows an error with a retry option when loading fails 26ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > hides admin controls from regular users 53ms
 ✓ src/pages/RegisterPage.test.tsx > RegisterPage > shows a duplicate email error from the server 288ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows the key event details 98ms
 ✓ src/api/client.test.ts > apiRequest > sends JSON with the bearer token and parses the response 9ms
 ✓ src/api/client.test.ts > apiRequest > returns undefined for 204 responses 1ms
 ✓ src/api/client.test.ts > apiRequest > throws an ApiError carrying the server message and status 2ms
 ✓ src/api/client.test.ts > apiRequest > exposes structured error details when the server sends them 1ms
 ✓ src/components/EventCard.test.tsx > EventCard > calls onBook when Book is clicked 30ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event is sold out 8ms
 ✓ src/components/EventCard.test.tsx > EventCard > disables booking when the event has already started 6ms
 ✓ src/components/EventCard.test.tsx > EventCard > shows admin actions only to admins 30ms
 ✓ src/lib/calendar.test.ts > buildIcs > produces a single VEVENT with UTC times and a default two-hour duration 3ms
 ✓ src/lib/calendar.test.ts > buildIcs > escapes commas, semicolons and newlines as RFC 5545 requires 0ms
 ✓ src/lib/calendar.test.ts > downloadIcs > downloads the calendar file through a temporary link 6ms
 ✓ src/components/WaitlistDialog.test.tsx > WaitlistDialog > explains the seat hold and joins with the chosen party size 151ms
 ✓ src/components/WaitlistDialog.test.tsx > WaitlistDialog > shows the server error 28ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > shows the ticket code with a scannable QR code 108ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > offers to add the event to a calendar 34ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > shows when the ticket was admitted at the door 11ms
 ✓ src/components/TicketDialog.test.tsx > TicketDialog > marks cancelled tickets as void 9ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > detects sold-out events 2ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > treats an event starting exactly now as started 1ms
 ✓ src/lib/eventStatus.test.ts > event status helpers > explains why an event cannot be booked, preferring "started" 1ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > creates an event 364ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > shows the server error when the event code is taken 76ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > lets people join the waitlist for a sold-out event 130ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > shows the place in line and lets the user leave 22ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > invites the user to claim seats being held for them 15ms
 ✓ src/components/EventCardWaitlist.test.tsx > EventCard Seat Relay controls > offers no waitlist once the event has started 4ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > announces held seats with a countdown 34ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > claims the seats 75ms
 ✓ src/components/SeatOfferBanner.test.tsx > SeatOfferBanner > renders nothing when there are no offers 1ms
 ✓ src/App.test.tsx > App routing > sends signed-out visitors to the login page 99ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > adds seats to an event 61ms
 ✓ src/pages/EventsPage.test.tsx > EventsPage > as an admin > deletes an event after confirmation 47ms
 ✓ src/App.test.tsx > App routing > logs the user out when the API rejects their token 42ms
 Test Files  24 passed (24)
      Tests  78 passed (78)
   Start at  14:39:54
   Duration  3.14s (environment 46%, tests 28%, setup 11%, transform 6%, import 6%, worker 3%)
Environment  jsdom was created 24 times · 16.51s total, 46% of tracked time
             create it once per worker with pool: 'vmThreads' (keeps per-file isolation) or isolate: false (shares it across files)
             learn more: https://vitest.dev/guide/improving-performance#test-environments
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   85.71 |    83.24 |   82.58 |   87.35 |                   
 src/api           |   95.65 |    95.45 |   91.66 |   96.87 |                   
  client.ts        |   95.83 |       95 |      75 |     100 | 52                
  endpoints.ts     |   95.45 |      100 |   93.75 |   95.45 | 90-92             
 src/auth          |   90.32 |    82.35 |    92.3 |   92.59 |                   
  AuthContext.tsx  |   90.32 |    82.35 |    92.3 |   92.59 | 39,77             
 src/components    |   82.15 |    86.52 |   77.88 |   84.23 |                   
  ...atsDialog.tsx |   76.47 |    83.33 |   66.66 |   81.25 | 28-29,37          
  ...ingDialog.tsx |   91.66 |    94.73 |   83.33 |   95.45 | 50                
  ...raScanner.tsx |    7.69 |     12.5 |       0 |    8.69 | 18-50             
  ...irmDialog.tsx |   81.81 |       80 |     100 |   81.81 | 25-26             
  EventCard.tsx    |     100 |       96 |     100 |     100 | 124               
  EventFilters.tsx |      80 |       95 |      75 |   71.42 | 32,70             
  ...ormDialog.tsx |   95.23 |    96.42 |     100 |     100 | 34                
  Layout.tsx       |      88 |    72.22 |      90 |    87.5 | 61,104-105        
  Modal.tsx        |     100 |    66.66 |     100 |     100 | 19-30             
  PickedForYou.tsx |   91.66 |    83.33 |      80 |      90 | 37                
  RouteGuards.tsx  |   81.81 |       50 |      75 |      80 | 21-22             
  ...ferBanner.tsx |     100 |     90.9 |     100 |     100 | 37                
  TicketDialog.tsx |   83.33 |    85.71 |   66.66 |   83.33 | 19,26             
  Toast.tsx        |   78.57 |    66.66 |   55.55 |     100 | 30                
  ...istDialog.tsx |   89.47 |      100 |   71.42 |   94.11 | 52                
 src/hooks         |   93.33 |      100 |   88.88 |     100 |                   
  useNow.ts        |    87.5 |      100 |      80 |     100 |                   
 src/lib           |     100 |     90.9 |     100 |     100 |                   
  countdown.ts     |     100 |       50 |     100 |     100 | 7                 
 src/pages         |    82.4 |    79.05 |   78.41 |   83.58 |                   
  AdminPage.tsx    |   82.81 |    81.81 |   82.14 |   82.14 | ...52-153,202-215 
  DoorPage.tsx     |      86 |       80 |   69.23 |   88.63 | 24,76-77,107-113  
  EventsPage.tsx   |   90.14 |    85.71 |   84.37 |   90.47 | ...09,142-144,175 
  HostPage.tsx     |   51.42 |     64.7 |   38.46 |   53.12 | 35,59,99-142      
  ...kingsPage.tsx |   85.71 |    80.85 |   76.19 |   89.47 | 32,60,68,101      
  ProfilePage.tsx  |    6.25 |        0 |       0 |    6.66 | 12-31             
  StubWallPage.tsx |    90.9 |    85.18 |   88.88 |     100 | 31,46,75,108      
  WalletPage.tsx   |   96.42 |       80 |     100 |   96.15 | 31                
 src/waitlist      |   96.55 |       75 |     100 |     100 |                   
  ...stContext.tsx |   96.55 |       75 |     100 |     100 | 69                
 src/wallet        |   95.83 |       75 |     100 |     100 |                   
  ...etContext.tsx |   95.83 |       75 |     100 |     100 | 59                
-------------------|---------|----------|---------|---------|-------------------
=============================== Coverage summary ===============================
Statements   : 85.71% ( 738/861 )
Branches     : 83.24% ( 452/543 )
Functions    : 82.58% ( 275/333 )
Lines        : 87.35% ( 670/767 )
================================================================================
```

