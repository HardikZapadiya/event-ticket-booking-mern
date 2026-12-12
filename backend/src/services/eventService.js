import { ConflictError, DuplicateKeyError, NotFoundError, ValidationError } from "../errors.js";
import { toPaise } from "../util/money.js";
import { wholeNumber } from "../util/validation.js";

export const CATEGORIES = ["concert", "conference", "sports", "theatre", "other"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function requiredText(value, label) {
  if (typeof value !== "string" || !value.trim()) throw new ValidationError(`Event ${label} is required`);
  return value.trim();
}

/** Validates the editable details and returns them in the shape the repository stores. */
function validDetails({ code, name, venue, category, startsAt, ticketPrice }) {
  if (!CATEGORIES.includes(category)) throw new ValidationError(`Category must be one of: ${CATEGORIES.join(", ")}`);
  if (!(startsAt instanceof Date) || Number.isNaN(startsAt.getTime())) {
    throw new ValidationError("Date and time are required and must be valid");
  }
  return {
    code: requiredText(code, "code").toUpperCase(),
    name: requiredText(name, "name"),
    venue: requiredText(venue, "venue"),
    category,
    startsAt,
    pricePaise: toPaise(ticketPrice),
  };
}

function asConflict(error) {
  return error instanceof DuplicateKeyError ? new ConflictError("An event with this code already exists") : error;
}

const isBlank = (value) => value === undefined || value === null || value === "";

function parseDay(value, label) {
  if (typeof value !== "string" || !DAY.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ValidationError(`${label} must look like YYYY-MM-DD`);
  }
  return new Date(`${value}T00:00:00Z`);
}

function parseRupees(value, label) {
  const amount = typeof value === "string" ? Number(value) : value;
  if (typeof amount !== "number" || Number.isNaN(amount) || amount < 0) throw new ValidationError(`${label} must be a positive number`);
  return Math.round(amount * 100);
}

export class EventService {
  constructor({ events, bookings, clock = () => new Date() }) {
    Object.assign(this, { events, bookings, clock });
  }

  async create({ seatsAvailable, ...details }) {
    const fields = { ...validDetails(details), seatsAvailable: wholeNumber(seatsAvailable, "Seats", 0) };
    try {
      return await this.events.create(fields);
    } catch (error) {
      throw asConflict(error);
    }
  }

  async get(id) {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError("Event not found");
    return event;
  }

  async update(id, details) {
    const fields = validDetails(details);
    try {
      const updated = await this.events.update(id, fields);
      if (!updated) throw new NotFoundError("Event not found");
      return updated;
    } catch (error) {
      throw asConflict(error);
    }
  }

  async delete(id) {
    await this.get(id);
    if (await this.bookings.existsForEvent(id)) {
      // Booking records must survive, so an event that has any cannot be removed.
      throw new ConflictError("Events with bookings cannot be deleted");
    }
    await this.events.delete(id);
  }

  async addSeats(id, seats) {
    wholeNumber(seats, "Seats", 1);
    const updated = await this.events.addSeats(id, seats);
    if (!updated) throw new NotFoundError("Event not found");
    return updated;
  }

  upcoming() {
    return this.search({});
  }

  /** Upcoming events matching every filter given. Dates are inclusive and in UTC. */
  async search({ name, venue, category, dateFrom, dateTo, minPrice, maxPrice }) {
    const criteria = { after: this.clock() };
    if (!isBlank(name)) criteria.name = String(name);
    if (!isBlank(venue)) criteria.venue = String(venue);
    if (!isBlank(category)) criteria.category = String(category);
    if (!isBlank(dateFrom)) criteria.from = parseDay(dateFrom, "From date");
    if (!isBlank(dateTo)) criteria.until = new Date(parseDay(dateTo, "To date").getTime() + DAY_MS);
    if (!isBlank(minPrice)) criteria.minPaise = parseRupees(minPrice, "Minimum price");
    if (!isBlank(maxPrice)) criteria.maxPaise = parseRupees(maxPrice, "Maximum price");

    if (criteria.from && criteria.until && criteria.from >= criteria.until) {
      throw new ValidationError("Start date must not be after end date");
    }
    if (criteria.minPaise > criteria.maxPaise) throw new ValidationError("Minimum price must not exceed maximum price");
    return this.events.search(criteria);
  }
}
