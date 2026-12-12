// In-memory stand-ins for the repositories, so business rules are tested without a database.
import { AuthenticationError, DuplicateKeyError } from "../../src/errors.js";

export const NOW = new Date("2030-01-01T12:00:00Z");

export class FakeClock {
  constructor(now = NOW) { this.now = new Date(now); }
  read = () => new Date(this.now);
  advanceDays(days) { this.now = new Date(this.now.getTime() + days * 86_400_000); }
}

export class InMemoryUserRepository {
  users = [];
  async create(fields) {
    if (this.users.some((u) => u.email === fields.email)) throw new DuplicateKeyError("email");
    const user = { id: String(this.users.length + 1), ...fields };
    this.users.push(user);
    return { ...user };
  }
  async findById(id) { return this.users.find((u) => u.id === id) ?? null; }
  async findByEmail(email) { return this.users.find((u) => u.email === email) ?? null; }
}

// Not secure on purpose: services only need *a* hasher and *a* token scheme.
export const fakeHasher = {
  hash: async (password) => `hashed:${password}`,
  verify: async (password, stored) => stored === `hashed:${password}`,
};
export const fakeTokens = {
  sign: (userId) => `token-for-${userId}`,
  verify(token) {
    if (!token.startsWith("token-for-")) throw new AuthenticationError("Invalid or expired token");
    return token.slice("token-for-".length);
  },
};
