import { ConflictError, ForbiddenError, NotFoundError } from "../errors.js";
import { wholeNumber } from "../util/validation.js";

const hasStarted = (event, now) => event.startsAt <= now;

export class BookingService {
  constructor({ events, bookings, clock = () => new Date() }) {
    Object.assign(this, { events, bookings, clock });
  }

  async book(userId, eventId, tickets) {
    wholeNumber(tickets, "Tickets", 1);
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError("Event not found");
    const now = this.clock();
    if (hasStarted(event, now)) throw new ConflictError("This event has already started");

    // One atomic "take seats if enough are left" step: this is what prevents overselling.
    const reserved = await this.events.reserveSeats(eventId, tickets);
    if (!reserved) {
      const { seatsAvailable } = await this.events.findById(eventId);
      throw new ConflictError(`Only ${seatsAvailable} seat(s) available`);
    }

    try {
      const booking = await this.bookings.create({
        userId, eventId, tickets,
        totalPaise: event.pricePaise * tickets, // the price now, kept even if it changes later
        bookedAt: now,
        status: "confirmed",
      });
      return this.#view(booking, reserved, now);
    } catch (error) {
      await this.events.releaseSeats(eventId, tickets); // no booking exists, so return the seats
      throw error;
    }
  }

  async forUser(userId) {
    const now = this.clock();
    const bookings = await this.bookings.findByUser(userId);
    return Promise.all(bookings.map(async (b) => this.#view(b, await this.events.findById(b.eventId), now)));
  }

  async cancel(userId, bookingId) {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new NotFoundError("Booking not found");
    if (booking.userId !== userId) throw new ForbiddenError("You can only cancel your own bookings");
    if (booking.status === "cancelled") throw new ConflictError("This booking is already cancelled");

    const now = this.clock();
    const event = await this.events.findById(booking.eventId);
    if (hasStarted(event, now)) throw new ConflictError("The event has already started");

    // Only one caller can flip confirmed -> cancelled, so seats are returned exactly once.
    const cancelled = await this.bookings.markCancelled(bookingId);
    if (!cancelled) throw new ConflictError("This booking is already cancelled");
    const updatedEvent = await this.events.releaseSeats(booking.eventId, booking.tickets);
    return this.#view(cancelled, updatedEvent, now);
  }

  #view(booking, event, now) {
    return { ...booking, event, canCancel: booking.status === "confirmed" && !hasStarted(event, now) };
  }
}
