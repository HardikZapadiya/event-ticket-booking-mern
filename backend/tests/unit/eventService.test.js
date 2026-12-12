import test from "node:test";
import assert from "node:assert/strict";
import { EventService } from "../../src/services/eventService.js";
import { ConflictError, NotFoundError, ValidationError } from "../../src/errors.js";
import { FakeClock, InMemoryBookingRepository, InMemoryEventRepository, NOW } from "../helpers/fakes.js";

const day = (n) => new Date(NOW.getTime() + n * 86_400_000);
const details = (patch = {}) => ({
  code: "EVT-001", name: "Indie Night", venue: "Town Hall, Ahmedabad", category: "concert",
  startsAt: day(10), ticketPrice: 499.5, seatsAvailable: 100, ...patch,
});

function setup() {
  const bookings = new InMemoryBookingRepository();
  const clock = new FakeClock();
  const service = new EventService({ events: new InMemoryEventRepository(), bookings, clock: clock.read });
  return { service, bookings };
}

test("create stores every field, keeping the price in paise", async () => {
  const event = await setup().service.create(details());
  assert.equal(event.code, "EVT-001");
  assert.equal(event.pricePaise, 49950);
  assert.equal(event.seatsAvailable, 100);
  assert.deepEqual(event.startsAt, day(10));
});

test("duplicate event codes are rejected, ignoring case and spaces", async () => {
  const { service } = setup();
  await service.create(details());
  await assert.rejects(service.create(details({ code: " evt-001 " })), ConflictError);
});

for (const [field, value] of [
  ["code", "  "], ["name", ""], ["venue", ""], ["category", "karaoke"],
  ["ticketPrice", -1], ["ticketPrice", 10.999], ["ticketPrice", NaN], ["ticketPrice", "10"],
  ["seatsAvailable", -5], ["seatsAvailable", 2.5], ["startsAt", new Date("nope")], ["startsAt", "2030-02-01"],
]) {
  test(`create rejects ${field} = ${String(value)}`, async () => {
    await assert.rejects(setup().service.create(details({ [field]: value })), ValidationError);
  });
}

async function catalogue() {
  const { service } = setup();
  await service.create(details({ code: "A", name: "Rock Fest", venue: "City Arena", category: "concert", ticketPrice: 1500, startsAt: day(20) }));
  await service.create(details({ code: "B", name: "PyCon", venue: "Expo Centre", category: "conference", ticketPrice: 3000, startsAt: day(5) }));
  await service.create(details({ code: "C", name: "Old Play", venue: "City Arena", category: "theatre", ticketPrice: 200, startsAt: day(-1) }));
  return service;
}
const codes = (found) => found.map((e) => e.code);
const dateOnly = (n) => day(n).toISOString().slice(0, 10);

test("upcoming leaves out past events and sorts by date", async () => {
  assert.deepEqual(codes(await (await catalogue()).upcoming()), ["B", "A"]);
});

for (const [label, filters, expected] of [
  ["name", { name: "rock" }, ["A"]],
  ["venue", { venue: "arena" }, ["A"]],
  ["category", { category: "conference" }, ["B"]],
  ["from date", { dateFrom: dateOnly(6) }, ["A"]],
  ["to date (inclusive)", { dateTo: dateOnly(5) }, ["B"]],
  ["min price", { minPrice: 2000 }, ["B"]],
  ["max price", { maxPrice: 1500 }, ["A"]],
  ["empty values are ignored", { name: "", minPrice: undefined }, ["B", "A"]],
  ["combined filters", { venue: "arena", category: "conference" }, []],
  ["wildcard characters are literal", { name: "%" }, []],
]) {
  test(`search by ${label}`, async () => {
    assert.deepEqual(codes(await (await catalogue()).search(filters)), expected);
  });
}

for (const filters of [
  { minPrice: 500, maxPrice: 100 },
  { dateFrom: dateOnly(2), dateTo: dateOnly(0) },
  { dateFrom: "01/02/2030" },
  { minPrice: "cheap" },
]) {
  test(`search rejects ${JSON.stringify(filters)}`, async () => {
    await assert.rejects((await catalogue()).search(filters), ValidationError);
  });
}

test("update changes details but never the seats", async () => {
  const { service } = setup();
  const event = await service.create(details());
  const { seatsAvailable, ...edit } = details({ name: "New Name", ticketPrice: 10 });
  const updated = await service.update(event.id, edit);
  assert.equal(updated.name, "New Name");
  assert.equal(updated.pricePaise, 1000);
  assert.equal(updated.seatsAvailable, 100);
});

test("update cannot take another event's code", async () => {
  const { service } = setup();
  await service.create(details({ code: "A" }));
  const other = await service.create(details({ code: "B" }));
  await assert.rejects(service.update(other.id, details({ code: "a" })), ConflictError);
});

test("update, delete and add seats report a missing event", async () => {
  const { service } = setup();
  await assert.rejects(service.update("999", details()), NotFoundError);
  await assert.rejects(service.delete("999"), NotFoundError);
  await assert.rejects(service.addSeats("999", 5), NotFoundError);
});

test("delete removes an event", async () => {
  const { service } = setup();
  const event = await service.create(details());
  await service.delete(event.id);
  await assert.rejects(service.get(event.id), NotFoundError);
});

test("an event with bookings cannot be deleted", async () => {
  const { service, bookings } = setup();
  const event = await service.create(details());
  await bookings.create({ eventId: event.id, userId: "1" });
  await assert.rejects(service.delete(event.id), { name: "ConflictError", message: /bookings/ });
});

test("add seats increases availability", async () => {
  const { service } = setup();
  const event = await service.create(details({ seatsAvailable: 5 }));
  assert.equal((await service.addSeats(event.id, 50)).seatsAvailable, 55);
});

for (const seats of [0, -1, 1.5, "10", true]) {
  test(`add seats rejects ${JSON.stringify(seats)} and changes nothing`, async () => {
    const { service } = setup();
    const event = await service.create(details({ seatsAvailable: 5 }));
    await assert.rejects(service.addSeats(event.id, seats), ValidationError);
    assert.equal((await service.get(event.id)).seatsAvailable, 5);
  });
}
