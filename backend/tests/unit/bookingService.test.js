import test from "node:test";
import assert from "node:assert/strict";
import { BookingService } from "../../src/services/bookingService.js";
import { EventService } from "../../src/services/eventService.js";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../../src/errors.js";
import { FakeClock, InMemoryBookingRepository, InMemoryEventRepository, NOW } from "../helpers/fakes.js";

async function setup({ seats = 10, price = 250.25 } = {}) {
  const events = new InMemoryEventRepository();
  const bookingRepo = new InMemoryBookingRepository();
  const clock = new FakeClock();
  const bookings = new BookingService({ events, bookings: bookingRepo, clock: clock.read });
  const eventService = new EventService({ events, bookings: bookingRepo, clock: clock.read });
  const event = await eventService.create({
    code: "E1", name: "Show", venue: "Hall", category: "concert",
    startsAt: new Date(NOW.getTime() + 10 * 86_400_000), ticketPrice: price, seatsAvailable: seats,
  });
  const seatsLeft = async () => (await events.findById(event.id)).seatsAvailable;
  return { bookings, bookingRepo, eventService, event, clock, seatsLeft };
}

test("a booking records everything and takes the seats", async () => {
  const { bookings, event, seatsLeft } = await setup();
  const booking = await bookings.book("u1", event.id, 3);
  assert.equal(booking.userId, "u1");
  assert.equal(booking.event.id, event.id);
  assert.equal(booking.tickets, 3);
  assert.equal(booking.totalPaise, 75075);
  assert.deepEqual(booking.bookedAt, NOW);
  assert.equal(booking.status, "confirmed");
  assert.equal(await seatsLeft(), 7);
});

test("the total keeps the price paid when the event is booked", async () => {
  const { bookings, eventService, event } = await setup();
  await bookings.book("u1", event.id, 2);
  await eventService.update(event.id, { ...event, ticketPrice: 999 });
  assert.equal((await bookings.forUser("u1"))[0].totalPaise, 50050);
});

test("the last seats can be booked", async () => {
  const { bookings, event, seatsLeft } = await setup();
  await bookings.book("u1", event.id, 10);
  assert.equal(await seatsLeft(), 0);
});

for (const tickets of [0, -2, 1.5, "2", true, null, undefined]) {
  test(`tickets = ${JSON.stringify(tickets)} is rejected and seats do not change`, async () => {
    const { bookings, event, seatsLeft } = await setup();
    await assert.rejects(bookings.book("u1", event.id, tickets), ValidationError);
    assert.equal(await seatsLeft(), 10);
  });
}

test("cannot book more than the seats available", async () => {
  const { bookings, event, seatsLeft } = await setup();
  await assert.rejects(bookings.book("u1", event.id, 11), { name: "ConflictError", message: /10 seat/ });
  assert.equal(await seatsLeft(), 10);
  assert.deepEqual(await bookings.forUser("u1"), []);
});

for (const days of [10, 11]) {
  test(`cannot book ${days} days later, once the event has started`, async () => {
    const { bookings, event, clock } = await setup();
    clock.advanceDays(days);
    await assert.rejects(bookings.book("u1", event.id, 1), { name: "ConflictError", message: /already started/ });
  });
}

test("booking a missing event", async () => {
  const { bookings } = await setup();
  await assert.rejects(bookings.book("u1", "999", 1), NotFoundError);
});

test("users only see their own bookings", async () => {
  const { bookings, event } = await setup();
  await bookings.book("u1", event.id, 1);
  assert.deepEqual(await bookings.forUser("u2"), []);
});

test("parallel requests never sell more seats than exist", async () => {
  const { bookings, event, seatsLeft } = await setup();
  const outcomes = await Promise.allSettled(Array.from({ length: 30 }, () => bookings.book("u1", event.id, 1)));
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 10);
  assert.ok(outcomes.filter((o) => o.status === "rejected").every((o) => o.reason instanceof ConflictError));
  assert.equal(await seatsLeft(), 0);
});

test("a failed booking record gives the seats back", async () => {
  const { bookings, bookingRepo, event, seatsLeft } = await setup();
  bookingRepo.create = async () => { throw new Error("database down"); };
  await assert.rejects(bookings.book("u1", event.id, 4), /database down/);
  assert.equal(await seatsLeft(), 10);
});

test("canCancel is true only for confirmed bookings of events yet to start", async () => {
  const { bookings, event, clock } = await setup();
  const booking = await bookings.book("u1", event.id, 1);
  assert.equal(booking.canCancel, true);
  clock.advanceDays(10);
  assert.equal((await bookings.forUser("u1"))[0].canCancel, false);
});

test("cancelling marks the booking and returns the seats", async () => {
  const { bookings, event, seatsLeft } = await setup();
  const booking = await bookings.book("u1", event.id, 4);
  const cancelled = await bookings.cancel("u1", booking.id);
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.canCancel, false);
  assert.equal(await seatsLeft(), 10);
});

test("only the owner can cancel", async () => {
  const { bookings, event, seatsLeft } = await setup();
  const booking = await bookings.book("u1", event.id, 4);
  await assert.rejects(bookings.cancel("u2", booking.id), ForbiddenError);
  assert.equal(await seatsLeft(), 6);
});

test("a booking cannot be cancelled twice, even at the same moment", async () => {
  const { bookings, event, seatsLeft } = await setup();
  const booking = await bookings.book("u1", event.id, 4);
  const outcomes = await Promise.allSettled([bookings.cancel("u1", booking.id), bookings.cancel("u1", booking.id)]);
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal(await seatsLeft(), 10); // returned once, not twice
});

test("cannot cancel after the event starts", async () => {
  const { bookings, event, clock, seatsLeft } = await setup();
  const booking = await bookings.book("u1", event.id, 4);
  clock.advanceDays(10);
  await assert.rejects(bookings.cancel("u1", booking.id), { name: "ConflictError", message: /already started/ });
  assert.equal(await seatsLeft(), 6);
});

test("cancelling a missing booking", async () => {
  const { bookings } = await setup();
  await assert.rejects(bookings.cancel("u1", "999"), NotFoundError);
});
