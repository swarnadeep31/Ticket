import { COLLECTIONS, type Database } from '../db/database.js';
import type { EventCategory } from './eventRepository.js';

export type Role = 'user' | 'owner' | 'admin';

/** Who is acting, for permission checks. */
export interface Actor {
  id: number;
  role: Role;
}

/** Event categories a user wants to see more or less of. */
export interface Preferences {
  likes: EventCategory[];
  dislikes: EventCategory[];
}

export const NO_PREFERENCES: Preferences = { likes: [], dislikes: [] };

export interface User {
  id: number;
  name: string;
  email: string;
  /** Empty for accounts that only ever signed in with Google. */
  passwordHash: string;
  role: Role;
  preferences: Preferences;
  /** False until a new account has been through the "choose your interests" step. */
  onboarded: boolean;
}

export type PublicUser = Omit<User, 'passwordHash'>;

/** A user as stored, including fields only admins see. */
export interface UserDocument {
  _id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
  walletBalanceCents: number;
  likedCategories: EventCategory[];
  dislikedCategories: EventCategory[];
  /** Google account id once the user has signed in with Google. */
  googleId?: string | null;
  /** Missing on accounts created before onboarding existed; those count as onboarded. */
  onboarded?: boolean;
}

const toUser = (doc: UserDocument): User => ({
  id: doc._id,
  name: doc.name,
  email: doc.email,
  passwordHash: doc.passwordHash,
  role: doc.role,
  preferences: { likes: doc.likedCategories, dislikes: doc.dislikedCategories },
  onboarded: doc.onboarded ?? true,
});

/** Persistence for user accounts. */
export class UserRepository {
  constructor(private readonly db: Database) {}

  private get users() {
    return this.db.collection<UserDocument>(COLLECTIONS.users);
  }

  async create(
    input: Omit<User, 'id' | 'preferences' | 'onboarded'> & {
      preferences?: Preferences;
      googleId?: string;
      /** Seeded and admin-created accounts can skip onboarding. */
      onboarded?: boolean;
    },
  ): Promise<User> {
    const preferences = input.preferences ?? NO_PREFERENCES;
    const doc: UserDocument = {
      _id: await this.db.nextId(COLLECTIONS.users),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date().toISOString(),
      walletBalanceCents: 0,
      likedCategories: preferences.likes,
      dislikedCategories: preferences.dislikes,
      googleId: input.googleId ?? null,
      onboarded: input.onboarded ?? false,
    };
    await this.users.insertOne(doc, this.db.options());
    return toUser(doc);
  }

  async updatePreferences(id: number, preferences: Preferences): Promise<void> {
    await this.users.updateOne(
      { _id: id },
      // Choosing interests (even none) is what completes onboarding.
      { $set: { likedCategories: preferences.likes, dislikedCategories: preferences.dislikes, onboarded: true } },
      this.db.options(),
    );
  }

  async setRole(id: number, role: Role): Promise<void> {
    await this.users.updateOne({ _id: id }, { $set: { role } }, this.db.options());
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const doc = await this.users.findOne({ email }, this.db.options());
    return doc ? toUser(doc) : undefined;
  }

  async findByGoogleId(googleId: string): Promise<User | undefined> {
    const doc = await this.users.findOne({ googleId }, this.db.options());
    return doc ? toUser(doc) : undefined;
  }

  async linkGoogle(id: number, googleId: string): Promise<void> {
    await this.users.updateOne({ _id: id }, { $set: { googleId } }, this.db.options());
  }

  async findById(id: number): Promise<User | undefined> {
    const doc = await this.users.findOne({ _id: id }, this.db.options());
    return doc ? toUser(doc) : undefined;
  }

  /** Every account, oldest first, as stored (for the admin panel). */
  listDocuments(): Promise<UserDocument[]> {
    return this.users.find({}, { sort: { _id: 1 }, ...this.db.options() }).toArray();
  }

  /**
   * Deletes an account and everything that belongs only to it (bookings,
   * places in line, wallet history). Events they host stay, without an owner.
   * Call inside a transaction.
   */
  async delete(id: number): Promise<void> {
    // Sequential on purpose: a transaction's session can't run operations in parallel.
    const options = this.db.options();
    await this.db.collection(COLLECTIONS.bookings).deleteMany({ userId: id }, options);
    await this.db.collection(COLLECTIONS.waitlist).deleteMany({ userId: id }, options);
    await this.db.collection(COLLECTIONS.wallet).deleteMany({ userId: id }, options);
    await this.db.collection(COLLECTIONS.events).updateMany({ ownerId: id }, { $set: { ownerId: null } }, options);
    await this.users.deleteOne({ _id: id }, options);
  }
}
