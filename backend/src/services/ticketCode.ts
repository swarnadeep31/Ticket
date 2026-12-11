import { randomInt } from 'node:crypto';

/** Unambiguous characters: no 0/O or 1/I, so codes survive being read aloud or typed. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const PREFIX = 'STB';
const BODY_LENGTH = 8;

/** A random ticket code such as `STB-7KQ2-M9XD` (32^8 ≈ 1.1 trillion combinations). */
export function generateTicketCode(): string {
  const body = Array.from({ length: BODY_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return format(body);
}

/**
 * Accepts the way door staff actually type codes (any case, spaces, missing
 * dashes, with or without the STB prefix) and returns the canonical form,
 * or null if it cannot be a ticket code.
 */
export function normalizeTicketCode(input: string): string | null {
  let compact = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (compact.length === PREFIX.length + BODY_LENGTH && compact.startsWith(PREFIX)) {
    compact = compact.slice(PREFIX.length);
  }
  if (compact.length !== BODY_LENGTH || [...compact].some((c) => !ALPHABET.includes(c))) return null;
  return format(compact);
}

const format = (body: string) => `${PREFIX}-${body.slice(0, 4)}-${body.slice(4)}`;
