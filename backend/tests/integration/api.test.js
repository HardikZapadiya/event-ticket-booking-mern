// Needs a running MongoDB. Uses its own database and wipes it between tests.
//   docker run -d -p 27017:27017 mongo:7      then      npm run test:integration
import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../../src/app.js";
import { buildServices } from "../../src/container.js";

const URI = process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/stubhouse_test";
let server, base, services;

before(async () => {
  await mongoose.connect(URI, { serverSelectionTimeoutMS: 3000 });
  services = buildServices({ jwtSecret: "integration-test-secret-integration-test" });
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
  server = createApp(services).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

beforeEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) await collection.deleteMany({});
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
});

async function call(method, path, { token, body } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}

async function signUp(email, role = "user") {
  if (role === "admin") await services.auth.register({ name: "Boss", email, password: "password123", role });
  else await call("POST", "/auth/register", { body: { name: "Asha", email, password: "password123" } });
  return (await call("POST", "/auth/login", { body: { email, password: "password123" } })).body.token;
}

const eventBody = (patch = {}) => ({
  code: "EVT-001", name: "Indie Night", venue: "Town Hall", category: "concert",
  starts_at: new Date(Date.now() + 10 * 86_400_000).toISOString(), ticket_price: 499.5, seats_available: 10, ...patch,
});

test("registration cannot create an admin, and never returns the hash", async () => {
  const { status, body } = await call("POST", "/auth/register", {
    body: { name: "Eve", email: "eve@example.com", password: "password123", role: "admin" },
  });
  assert.equal(status, 201);
  assert.equal(body.role, "user");
  assert.equal("passwordHash" in body, false);
});

test("every protected route needs a valid token", async () => {
  for (const [method, path] of [["GET", "/events"], ["GET", "/events/search"], ["POST", "/events"], ["PUT", "/events/1"],
    ["DELETE", "/events/1"], ["POST", "/events/1/book"], ["POST", "/events/1/add-seats"], ["GET", "/bookings/me"], ["POST", "/bookings/1/cancel"]]) {
    assert.equal((await call(method, path)).status, 401, `${method} ${path}`);
    assert.equal((await call(method, path, { token: "forged" })).status, 401, `${method} ${path} forged`);
  }
});

test("regular users cannot use admin routes", async () => {
  const admin = await signUp("boss@example.com", "admin");
  const user = await signUp("asha@example.com");
  const { body: event } = await call("POST", "/events", { token: admin, body: eventBody() });
  assert.equal((await call("POST", "/events", { token: user, body: eventBody({ code: "X" }) })).status, 403);
  assert.equal((await call("PUT", `/events/${event.id}`, { token: user, body: eventBody() })).status, 403);
  assert.equal((await call("DELETE", `/events/${event.id}`, { token: user })).status, 403);
  assert.equal((await call("POST", `/events/${event.id}/add-seats`, { token: user, body: { seats: 1 } })).status, 403);
});

test("admin manages events and the database enforces unique codes", async () => {
  const admin = await signUp("boss@example.com", "admin");
  const created = await call("POST", "/events", { token: admin, body: eventBody() });
  assert.equal(created.status, 201);
  assert.equal(created.body.ticket_price, 499.5);

  const duplicate = await call("POST", "/events", { token: admin, body: eventBody({ code: "evt-001" }) });
  assert.equal(duplicate.status, 409);
  assert.match(duplicate.body.detail, /code already exists/);

  const id = created.body.id;
  assert.equal((await call("PUT", `/events/${id}`, { token: admin, body: eventBody({ name: "Renamed" }) })).body.name, "Renamed");
  assert.equal((await call("POST", `/events/${id}/add-seats`, { token: admin, body: { seats: 50 } })).body.seats_available, 60);
  assert.equal((await call("DELETE", `/events/${id}`, { token: admin })).status, 204);
  assert.deepEqual((await call("GET", "/events", { token: admin })).body, []);
});

test("search filters and treats regex characters literally", async () => {
  const admin = await signUp("boss@example.com", "admin");
  await call("POST", "/events", { token: admin, body: eventBody() });
  const found = await call("GET", "/events/search?name=indie&max_price=500", { token: admin });
  assert.deepEqual(found.body.map((e) => e.code), ["EVT-001"]);
  assert.deepEqual((await call("GET", "/events/search?name=.*", { token: admin })).body, []);
  assert.equal((await call("GET", "/events/search?min_price=9&max_price=1", { token: admin })).status, 422);
});

test("booking, listing and cancelling keep seats consistent", async () => {
  const admin = await signUp("boss@example.com", "admin");
  const user = await signUp("asha@example.com");
  const { body: event } = await call("POST", "/events", { token: admin, body: eventBody() });

  const booked = await call("POST", `/events/${event.id}/book`, { token: user, body: { tickets: 2 } });
  assert.equal(booked.status, 201);
  assert.equal(booked.body.total_price, 999);
  assert.equal((await call("GET", "/events", { token: user })).body[0].seats_available, 8);

  const mine = (await call("GET", "/bookings/me", { token: user })).body;
  assert.equal(mine[0].can_cancel, true);

  const stranger = await signUp("ravi@example.com");
  assert.equal((await call("POST", `/bookings/${booked.body.id}/cancel`, { token: stranger })).status, 403);

  const cancelled = await call("POST", `/bookings/${booked.body.id}/cancel`, { token: user });
  assert.equal(cancelled.body.status, "cancelled");
  assert.equal((await call("POST", `/bookings/${booked.body.id}/cancel`, { token: user })).status, 409);
  assert.equal((await call("GET", "/events", { token: user })).body[0].seats_available, 10);
});

test("bad ticket counts and unknown ids are rejected cleanly", async () => {
  const admin = await signUp("boss@example.com", "admin");
  const { body: event } = await call("POST", "/events", { token: admin, body: eventBody() });
  for (const tickets of [0, 1.5, "2", true, 11]) {
    const { status } = await call("POST", `/events/${event.id}/book`, { token: admin, body: { tickets } });
    assert.ok([409, 422].includes(status), `tickets=${tickets} gave ${status}`);
  }
  assert.equal((await call("GET", "/events", { token: admin })).body[0].seats_available, 10);
  assert.equal((await call("POST", "/events/not-an-id/book", { token: admin, body: { tickets: 1 } })).status, 404);
});

test("30 parallel bookings for 10 seats sell exactly 10", async () => {
  const admin = await signUp("boss@example.com", "admin");
  const user = await signUp("asha@example.com");
  const { body: event } = await call("POST", "/events", { token: admin, body: eventBody() });

  const results = await Promise.all(Array.from({ length: 30 }, () =>
    call("POST", `/events/${event.id}/book`, { token: user, body: { tickets: 1 } })));

  assert.equal(results.filter((r) => r.status === 201).length, 10);
  assert.equal(results.filter((r) => r.status === 409).length, 20);
  assert.equal((await call("GET", "/events", { token: user })).body[0].seats_available, 0);
});

test("an event that has started cannot be booked", async () => {
  const admin = await signUp("boss@example.com", "admin");
  const { body: event } = await call("POST", "/events", { token: admin, body: eventBody({ starts_at: new Date(Date.now() + 1500).toISOString() }) });
  await new Promise((resolve) => setTimeout(resolve, 1700));
  assert.equal((await call("POST", `/events/${event.id}/book`, { token: admin, body: { tickets: 1 } })).status, 409);
});
