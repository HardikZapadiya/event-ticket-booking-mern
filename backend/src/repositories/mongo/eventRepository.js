import { Event } from "./models.js";
import { escapeRegex, mapDuplicate, toPlain, validId } from "./helpers.js";

const AFTER = { new: true, lean: true }; // return the document as it is after the update

export class MongoEventRepository {
  create(fields) {
    return mapDuplicate(async () => toPlain((await Event.create(fields)).toObject()));
  }

  async findById(id) {
    return validId(id) ? toPlain(await Event.findById(id).lean()) : null;
  }

  update(id, fields) {
    if (!validId(id)) return null;
    // `runValidators` keeps the schema rules on updates; seats are deliberately not in `fields`.
    return mapDuplicate(async () => toPlain(await Event.findByIdAndUpdate(id, { $set: fields }, { ...AFTER, runValidators: true })));
  }

  async delete(id) {
    if (validId(id)) await Event.deleteOne({ _id: id });
  }

  async search({ after, name, venue, category, from, until, minPaise, maxPaise }) {
    const query = { startsAt: { $gt: after } };
    if (from) query.startsAt.$gte = from;
    if (until) query.startsAt.$lt = until;
    // Escaped, so "." or "(" in a search box is plain text, not a regular expression.
    if (name) query.name = new RegExp(escapeRegex(name), "i");
    if (venue) query.venue = new RegExp(escapeRegex(venue), "i");
    if (category) query.category = category;
    if (minPaise !== undefined || maxPaise !== undefined) {
      query.pricePaise = {};
      if (minPaise !== undefined) query.pricePaise.$gte = minPaise;
      if (maxPaise !== undefined) query.pricePaise.$lte = maxPaise;
    }
    return (await Event.find(query).sort({ startsAt: 1, _id: 1 }).lean()).map(toPlain);
  }

  async addSeats(id, seats) {
    return validId(id) ? toPlain(await Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, AFTER)) : null;
  }

  /** Takes seats only if enough remain. One database operation, so it cannot oversell. */
  async reserveSeats(id, seats) {
    if (!validId(id)) return null;
    const filter = { _id: id, seatsAvailable: { $gte: seats } };
    return toPlain(await Event.findOneAndUpdate(filter, { $inc: { seatsAvailable: -seats } }, AFTER));
  }

  async releaseSeats(id, seats) {
    return this.addSeats(id, seats);
  }
}
