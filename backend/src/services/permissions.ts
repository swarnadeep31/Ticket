import { ForbiddenError } from '../errors.js';
import type { Event } from '../repositories/eventRepository.js';
import type { Actor } from '../repositories/userRepository.js';

/** Admins manage every event; hosts manage only the events they own. */
export function assertCanManageEvent(event: Pick<Event, 'ownerId'>, actor: Actor): void {
  if (actor.role === 'admin') return;
  if (actor.role === 'owner' && event.ownerId === actor.id) return;
  throw new ForbiddenError('You can only manage events you host');
}
