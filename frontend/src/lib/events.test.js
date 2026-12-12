import test from "node:test";
import assert from "node:assert/strict";
import { bookingState, searchQuery, ticketError } from "./events.js";

const now = new Date("2030-01-01T12:00:00Z");
const event = (overrides) => ({ starts_at: "2030-01-02T12:00:00Z", seats_available: 5, ...overrides });

test("an upcoming event with seats can be booked", () => {
  assert.deepEqual(bookingState(event(), now), { disabled: false, label: "Book" });
});

test("a sold out event cannot be booked", () => {
  assert.deepEqual(bookingState(event({ seats_available: 0 }), now), { disabled: true, label: "Sold out" });
});

test("a started event cannot be booked", () => {
  const started = event({ starts_at: "2030-01-01T12:00:00Z" });
  assert.deepEqual(bookingState(started, now), { disabled: true, label: "Started" });
});

test("ticket count must be a whole number within the seats left", () => {
  for (const bad of ["", "0", "-1", "1.5", "abc", "6"]) {
    assert.ok(ticketError(bad, 5), `expected an error for "${bad}"`);
  }
  assert.equal(ticketError("5", 5), "");
});

test("empty search filters are left out of the query", () => {
  assert.equal(searchQuery({ name: "rock", venue: "", max_price: "0" }), "name=rock&max_price=0");
});
