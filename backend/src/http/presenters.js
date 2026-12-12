// Domain objects to the JSON the frontend expects (snake_case, prices in rupees).
import { toRupees } from "../util/money.js";

export const eventJson = (e) => ({
  id: e.id,
  code: e.code,
  name: e.name,
  venue: e.venue,
  category: e.category,
  starts_at: e.startsAt.toISOString(),
  ticket_price: toRupees(e.pricePaise),
  seats_available: e.seatsAvailable,
});

export const bookingJson = (b) => ({
  id: b.id,
  tickets: b.tickets,
  total_price: toRupees(b.totalPaise),
  booked_at: b.bookedAt.toISOString(),
  status: b.status,
  can_cancel: b.canCancel,
  event: eventJson(b.event),
});
