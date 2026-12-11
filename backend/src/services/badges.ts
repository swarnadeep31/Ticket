import type { EventCategory } from '../repositories/eventRepository.js';

/** The facts about an attended booking that badges are judged on. */
export interface AttendedStub {
  tickets: number;
  category: EventCategory;
  venue: string;
  startsAt: string;
  bookedAt: string;
  checkedInAt: string | null;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earned: boolean;
  progress: { current: number; target: number };
}

interface BadgeRule {
  id: string;
  name: string;
  description: string;
  target: number;
  /** Raw progress measure; capped at `target` when reported. */
  measure: (stubs: AttendedStub[]) => number;
}

const DAY_MS = 86_400_000;
const distinct = (values: string[]) => new Set(values.map((v) => v.trim().toLowerCase())).size;
const daysAhead = (s: AttendedStub) => Math.floor((Date.parse(s.startsAt) - Date.parse(s.bookedAt)) / DAY_MS);
const maxOf = (values: number[]) => values.reduce((a, b) => Math.max(a, b), 0);

/** Badge catalogue. Add a rule here and it appears on every Stub Wall. */
const RULES: BadgeRule[] = [
  { id: 'opening-night', name: 'Opening Night', description: 'Go to your first event', target: 1, measure: (s) => s.length },
  { id: 'regular', name: 'Regular', description: 'Go to 5 events', target: 5, measure: (s) => s.length },
  {
    id: 'genre-hopper',
    name: 'Genre Hopper',
    description: 'Try 3 different kinds of event',
    target: 3,
    measure: (s) => distinct(s.map((x) => x.category)),
  },
  {
    id: 'venue-hopper',
    name: 'Venue Hopper',
    description: 'Visit 3 different venues',
    target: 3,
    measure: (s) => distinct(s.map((x) => x.venue)),
  },
  {
    id: 'bring-the-crew',
    name: 'Bring the Crew',
    description: 'Book 4 or more tickets in one go',
    target: 4,
    measure: (s) => maxOf(s.map((x) => x.tickets)),
  },
  {
    id: 'early-bird',
    name: 'Early Bird',
    description: 'Book an event at least 30 days ahead',
    target: 30,
    measure: (s) => maxOf(s.map(daysAhead)),
  },
  {
    id: 'culture-vulture',
    name: 'Culture Vulture',
    description: 'See 2 theatre performances',
    target: 2,
    measure: (s) => s.filter((x) => x.category === 'theatre').length,
  },
  {
    id: 'scanned-in',
    name: 'Scanned In',
    description: 'Get your stub scanned at the door 3 times',
    target: 3,
    measure: (s) => s.filter((x) => x.checkedInAt !== null).length,
  },
];

/** Pure: works out every badge and its progress from a user's attended events. */
export function evaluateBadges(stubs: AttendedStub[]): Badge[] {
  return RULES.map(({ id, name, description, target, measure }) => {
    const current = Math.min(target, Math.max(0, measure(stubs)));
    return { id, name, description, earned: current >= target, progress: { current, target } };
  });
}
