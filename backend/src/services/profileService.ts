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

  async get(userId: number): Promise<Profile> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError('Account not found');
    return { ...toPublic(user), walletBalance: (await this.wallet.summary(userId)).balance };
  }

  async updatePreferences(userId: number, preferences: Preferences): Promise<Profile> {
    await this.get(userId);
    await this.users.updatePreferences(userId, preferences);
    return this.get(userId);
  }

  /**
   * "Picked for you": upcoming events in the categories the user likes,
   * soonest first. With no likes, everything upcoming except their dislikes.
   */
  async recommendations(userId: number): Promise<Event[]> {
    const { likes, dislikes } = (await this.get(userId)).preferences;
    return (await this.events.listUpcoming(this.now())).filter((e) =>
      likes.length > 0 ? likes.includes(e.category) : !dislikes.includes(e.category),
    );
  }
}
