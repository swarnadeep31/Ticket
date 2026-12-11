import { NotFoundError } from '../errors.js';
import type { Preferences, PublicUser, UserRepository } from '../repositories/userRepository.js';
import type { Event, EventRepository } from '../repositories/eventRepository.js';
import { toPublic } from './authService.js';
import type { WalletService } from './walletService.js';

export interface Profile extends PublicUser {
  walletBalance: number;
}

/** The signed-in user's own account details. */
export class ProfileService {
  constructor(
    private readonly users: UserRepository,
    private readonly wallet: WalletService,
    private readonly events: EventRepository,
    private readonly now: () => Date,
  ) {}

  get(userId: number): Profile {
    const user = this.users.findById(userId);
    if (!user) throw new NotFoundError('Account not found');
    return { ...toPublic(user), walletBalance: this.wallet.summary(userId).balance };
  }

  updatePreferences(userId: number, preferences: Preferences): Profile {
    this.get(userId);
    this.users.updatePreferences(userId, preferences);
    return this.get(userId);
  }

  /**
   * "Picked for you": upcoming events in the categories the user likes,
   * soonest first. With no likes, everything upcoming except their dislikes.
   */
  recommendations(userId: number): Event[] {
    const { likes, dislikes } = this.get(userId).preferences;
    return this.events
      .listUpcoming(this.now())
      .filter((e) => (likes.length > 0 ? likes.includes(e.category) : !dislikes.includes(e.category)));
  }
}
