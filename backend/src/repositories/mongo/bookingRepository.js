import { Booking } from "./models.js";
import { toPlain, validId } from "./helpers.js";

export class MongoBookingRepository {
  async create(fields) {
    return toPlain((await Booking.create(fields)).toObject());
  }

  async findById(id) {
    return validId(id) ? toPlain(await Booking.findById(id).lean()) : null;
  }

  async findByUser(userId) {
    return (await Booking.find({ userId }).sort({ bookedAt: -1, _id: -1 }).lean()).map(toPlain);
  }

  async existsForEvent(eventId) {
    return Boolean(await Booking.exists({ eventId }));
  }

  /** Matches only a confirmed booking, so of two simultaneous cancels exactly one wins. */
  async markCancelled(id) {
    const filter = { _id: id, status: "confirmed" };
    return toPlain(await Booking.findOneAndUpdate(filter, { $set: { status: "cancelled" } }, { new: true, lean: true }));
  }
}
