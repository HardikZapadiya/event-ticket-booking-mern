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

export class InMemoryEventRepository {
  events = [];
  async create(fields) {
    if (this.events.some((e) => e.code === fields.code)) throw new DuplicateKeyError("code");
    const event = { id: String(this.events.length + 1), ...fields };
    this.events.push(event);
    return { ...event };
  }
  async findById(id) {
    const found = this.events.find((e) => e.id === id);
    return found ? { ...found } : null;
  }
  async update(id, fields) {
    const found = this.events.find((e) => e.id === id);
    if (!found) return null;
    if (this.events.some((e) => e.id !== id && e.code === fields.code)) throw new DuplicateKeyError("code");
    Object.assign(found, fields);
    return { ...found };
  }
  async delete(id) { this.events = this.events.filter((e) => e.id !== id); }
  async search({ after, name, venue, category, from, until, minPaise, maxPaise }) {
    const has = (text, part) => text.toLowerCase().includes(part.toLowerCase());
    return this.events
      .filter((e) => e.startsAt > after)
      .filter((e) => !name || has(e.name, name))
      .filter((e) => !venue || has(e.venue, venue))
      .filter((e) => !category || e.category === category)
      .filter((e) => !from || e.startsAt >= from)
      .filter((e) => !until || e.startsAt < until)
      .filter((e) => minPaise === undefined || e.pricePaise >= minPaise)
      .filter((e) => maxPaise === undefined || e.pricePaise <= maxPaise)
      .sort((a, b) => a.startsAt - b.startsAt)
      .map((e) => ({ ...e }));
  }
  // The three seat operations are atomic in Mongo; here every call runs to completion.
  async addSeats(id, seats) { return this.#shift(id, seats); }
  async reserveSeats(id, seats) {
    const found = this.events.find((e) => e.id === id);
    return found && found.seatsAvailable >= seats ? this.#shift(id, -seats) : null;
  }
  async releaseSeats(id, seats) { return this.#shift(id, seats); }
  #shift(id, delta) {
    const found = this.events.find((e) => e.id === id);
    if (!found) return null;
    found.seatsAvailable += delta;
    return { ...found };
  }
}

export class InMemoryBookingRepository {
  bookings = [];
  async create(fields) {
    const booking = { id: String(this.bookings.length + 1), ...fields };
    this.bookings.push(booking);
    return { ...booking };
  }
  async findById(id) {
    const found = this.bookings.find((b) => b.id === id);
    return found ? { ...found } : null;
  }
  async findByUser(userId) {
    return this.bookings.filter((b) => b.userId === userId).reverse().map((b) => ({ ...b }));
  }
  async existsForEvent(eventId) { return this.bookings.some((b) => b.eventId === eventId); }
  /** Only a confirmed booking can be cancelled, so a double cancel returns null. */
  async markCancelled(id) {
    const found = this.bookings.find((b) => b.id === id && b.status === "confirmed");
    if (!found) return null;
    found.status = "cancelled";
    return { ...found };
  }
}
