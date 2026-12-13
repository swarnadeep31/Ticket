/**
 * Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD, a demo host
 * (host@example.com / Host@12345) who owns a handful of sample events, and a
 * demo user (sam@example.com / Sam@12345) with preferences, wallet credit and
 * a history of past events so the Stub Wall has content.
 *
 *   npm run seed
 */
import { loadConfig } from '../config.js';
import { connectDatabase, type Database } from '../db/database.js';
import { UserRepository } from '../repositories/userRepository.js';
import { EventRepository, type NewEvent } from '../repositories/eventRepository.js';
import { BookingRepository } from '../repositories/bookingRepository.js';
import { hashPassword } from '../services/passwordHasher.js';
import { WalletRepository } from '../repositories/walletRepository.js';

const daysFromNow = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const SAMPLE_EVENTS: NewEvent[] = [
  { code: 'NEON-NIGHTS', name: 'Neon Nights Live', venue: 'Harbour Arena', category: 'concert', startsAt: daysFromNow(12, 19), ticketPrice: 59.0, seatsAvailable: 250 },
  { code: 'DEVSUMMIT', name: 'DevSummit 2027', venue: 'Expo Convention Centre', category: 'conference', startsAt: daysFromNow(30, 9), ticketPrice: 199.0, seatsAvailable: 400 },
  { code: 'CITY-DERBY', name: 'City Derby Final', venue: 'Riverside Stadium', category: 'sports', startsAt: daysFromNow(8, 15), ticketPrice: 85.5, seatsAvailable: 1200 },
  { code: 'MACBETH', name: 'Macbeth', venue: 'Royal Playhouse', category: 'theatre', startsAt: daysFromNow(20, 18), ticketPrice: 42.0, seatsAvailable: 120 },
  { code: 'LAUGH-LAB', name: 'Laugh Lab Stand-up', venue: 'The Basement Club', category: 'comedy', startsAt: daysFromNow(5, 20), ticketPrice: 25.0, seatsAvailable: 3 },
  { code: 'SUNFEST', name: 'Sunrise Music Festival', venue: 'Lakeside Park', category: 'festival', startsAt: daysFromNow(45, 11), ticketPrice: 120.0, seatsAvailable: 0 },
  { code: 'JAZZ-CELLAR', name: 'Jazz in the Cellar', venue: 'Blue Note Hall', category: 'concert', startsAt: daysFromNow(16, 21), ticketPrice: 35.0, seatsAvailable: 80 },
];

/** Past events the demo user attended: [event, tickets, days booked in advance, checked in at the door]. */
const DEMO_HISTORY: [NewEvent, number, number, boolean][] = [
  [{ code: 'PAST-ECHO', name: 'Echo Park Sessions', venue: 'Harbour Arena', category: 'concert', startsAt: daysFromNow(-120, 20), ticketPrice: 45, seatsAvailable: 0 }, 2, 40, true],
  [{ code: 'PAST-HAMLET', name: 'Hamlet', venue: 'Royal Playhouse', category: 'theatre', startsAt: daysFromNow(-75, 19), ticketPrice: 38, seatsAvailable: 0 }, 1, 12, true],
  [{ code: 'PAST-DERBY', name: 'Spring Derby', venue: 'Riverside Stadium', category: 'sports', startsAt: daysFromNow(-40, 15), ticketPrice: 60, seatsAvailable: 0 }, 4, 9, false],
  [{ code: 'PAST-PUNCH', name: 'Punchline Friday', venue: 'The Basement Club', category: 'comedy', startsAt: daysFromNow(-14, 21), ticketPrice: 22, seatsAvailable: 0 }, 2, 5, true],
];

async function seedDemoUser(db: Database, users: UserRepository, events: EventRepository) {
  const email = 'sam@example.com';
  if (await users.findByEmail(email)) return;
  const sam = await users.create({
    name: 'Sam Rivera',
    email,
    passwordHash: await hashPassword('Sam@12345'),
    role: 'user',
    preferences: { likes: ['concert', 'comedy', 'festival'], dislikes: ['conference'] },
    onboarded: true,
  });
  await new WalletRepository(db).apply({
    userId: sam.id,
    type: 'top_up',
    amountCents: 250_00,
    description: 'Demo top-up',
    createdAt: new Date().toISOString(),
  });
  const bookings = new BookingRepository(db, events);
  for (const [event, tickets, daysAhead, scanned] of DEMO_HISTORY) {
    const created = (await events.findByCode(event.code)) ?? (await events.create(event));
    const startsAt = new Date(created.startsAt);
    const booking = await bookings.create({
      userId: sam.id,
      eventId: created.id,
      tickets,
      totalPriceCents: Math.round(created.ticketPrice * 100) * tickets,
      bookedAt: new Date(startsAt.getTime() - daysAhead * 86_400_000).toISOString(),
    });
    if (scanned) await bookings.markCheckedIn(booking.id, new Date(startsAt.getTime() - 30 * 60_000).toISOString());
  }
  console.log(`Created demo user ${email} with ${DEMO_HISTORY.length} past events`);
}

async function seed() {
  const config = loadConfig();
  const db = await connectDatabase(config.mongoUri, config.databaseName);
  const users = new UserRepository(db);
  const events = new EventRepository(db);

  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
  if (await users.findByEmail(email)) {
    console.log(`Admin ${email} already exists`);
  } else {
    await users.create({ name: 'Administrator', email, passwordHash: await hashPassword(password), role: 'admin', onboarded: true });
    console.log(`Created admin ${email}`);
  }

  const hostEmail = 'host@example.com';
  const host =
    (await users.findByEmail(hostEmail)) ??
    (await users.create({ name: 'Harbour Live', email: hostEmail, passwordHash: await hashPassword('Host@12345'), role: 'owner', onboarded: true }));

  if ((await events.listUpcoming(new Date(0))).length === 0) {
    for (const e of SAMPLE_EVENTS) await events.create({ ...e, ownerId: host.id });
    console.log(`Inserted ${SAMPLE_EVENTS.length} sample events hosted by ${hostEmail}`);
  }
  await seedDemoUser(db, users, events);
  await db.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
