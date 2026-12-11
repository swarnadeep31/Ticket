/**
 * Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD and, if the
 * database has no events yet, a handful of sample events.
 *
 *   npm run seed
 */
import 'dotenv/config';
import { loadConfig } from '../config.js';
import { openDatabase } from '../db/database.js';
import { UserRepository } from '../repositories/userRepository.js';
import { EventRepository, type NewEvent } from '../repositories/eventRepository.js';
import { hashPassword } from '../services/passwordHasher.js';

const daysFromNow = (days: number, hourUtc: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hourUtc, 0, 0, 0);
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

async function seed() {
  const config = loadConfig();
  const db = openDatabase(config.databaseFile);
  const users = new UserRepository(db);
  const events = new EventRepository(db);

  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
  if (users.findByEmail(email)) {
    console.log(`Admin ${email} already exists`);
  } else {
    users.create({ name: 'Administrator', email, passwordHash: await hashPassword(password), role: 'admin' });
    console.log(`Created admin ${email}`);
  }

  if (events.listUpcoming(new Date(0)).length === 0) {
    SAMPLE_EVENTS.forEach((e) => events.create(e));
    console.log(`Inserted ${SAMPLE_EVENTS.length} sample events`);
  }
  db.close();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
