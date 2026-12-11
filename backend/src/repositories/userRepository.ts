import type { Database } from '../db/database.js';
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
  passwordHash: string;
  role: Role;
  preferences: Preferences;
}

export type PublicUser = Omit<User, 'passwordHash'>;

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  liked_categories: string;
  disliked_categories: string;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  passwordHash: row.password_hash,
  role: row.role,
  preferences: { likes: JSON.parse(row.liked_categories), dislikes: JSON.parse(row.disliked_categories) },
});

/** Persistence for user accounts. */
export class UserRepository {
  constructor(private readonly db: Database) {}

  create(input: Omit<User, 'id' | 'preferences'> & { preferences?: Preferences }): User {
    const preferences = input.preferences ?? NO_PREFERENCES;
    const result = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, liked_categories, disliked_categories)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.name,
        input.email,
        input.passwordHash,
        input.role,
        JSON.stringify(preferences.likes),
        JSON.stringify(preferences.dislikes),
      );
    return this.findById(Number(result.lastInsertRowid))!;
  }

  updatePreferences(id: number, preferences: Preferences): void {
    this.db
      .prepare('UPDATE users SET liked_categories = ?, disliked_categories = ? WHERE id = ?')
      .run(JSON.stringify(preferences.likes), JSON.stringify(preferences.dislikes), id);
  }

  findByEmail(email: string): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | UserRow
      | undefined;
    return row && toUser(row);
  }

  findById(id: number): User | undefined {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row && toUser(row);
  }
}
