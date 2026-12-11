import { NotFoundError } from '../errors.js';
import type { PublicUser, UserRepository } from '../repositories/userRepository.js';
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
  ) {}

  get(userId: number): Profile {
    const user = this.users.findById(userId);
    if (!user) throw new NotFoundError('Account not found');
    return { ...toPublic(user), walletBalance: this.wallet.summary(userId).balance };
  }
}
