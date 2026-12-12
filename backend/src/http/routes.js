import { Router } from "express";
import { ValidationError } from "../errors.js";
import { parseInstant } from "../util/validation.js";
import { authenticate, requireAdmin } from "./middleware.js";
import { bookingJson, eventJson } from "./presenters.js";

/** The body must be a JSON object, otherwise destructuring would throw a 500. */
function bodyOf(req) {
  if (typeof req.body !== "object" || req.body === null || Array.isArray(req.body)) {
    throw new ValidationError("Request body must be a JSON object");
  }
  return req.body;
}

/** Maps the snake_case request body to the service's camelCase details. */
function eventDetails(body) {
  return {
    code: body.code,
    name: body.name,
    venue: body.venue,
    category: body.category,
    startsAt: parseInstant(body.starts_at),
    ticketPrice: body.ticket_price,
  };
}

export function authRoutes({ auth }) {
  const router = Router();
  router.post("/register", async (req, res) => {
    const { name, email, password } = bodyOf(req); // role is never read: nobody can self-promote
    res.status(201).json(await auth.register({ name, email, password }));
  });
  router.post("/login", async (req, res) => {
    const { email, password } = bodyOf(req);
    res.json(await auth.login(email, password));
  });
  return router;
}

export function eventRoutes({ auth, events, bookings }) {
  const router = Router();
  router.use(authenticate(auth));

  router.get("/", async (_req, res) => res.json((await events.upcoming()).map(eventJson)));

  // Declared before "/:id" routes so "search" is not mistaken for an id.
  router.get("/search", async (req, res) => {
    const q = req.query;
    const found = await events.search({
      name: q.name, venue: q.venue, category: q.category,
      dateFrom: q.date_from, dateTo: q.date_to, minPrice: q.min_price, maxPrice: q.max_price,
    });
    res.json(found.map(eventJson));
  });

  router.post("/", requireAdmin, async (req, res) => {
    const body = bodyOf(req);
    const created = await events.create({ ...eventDetails(body), seatsAvailable: body.seats_available });
    res.status(201).json(eventJson(created));
  });

  router.put("/:id", requireAdmin, async (req, res) => {
    res.json(eventJson(await events.update(req.params.id, eventDetails(bodyOf(req)))));
  });

  router.delete("/:id", requireAdmin, async (req, res) => {
    await events.delete(req.params.id);
    res.status(204).end();
  });

  router.post("/:id/add-seats", requireAdmin, async (req, res) => {
    res.json(eventJson(await events.addSeats(req.params.id, bodyOf(req).seats)));
  });

  router.post("/:id/book", async (req, res) => {
    const booking = await bookings.book(req.user.id, req.params.id, bodyOf(req).tickets);
    res.status(201).json(bookingJson(booking));
  });

  return router;
}

export function bookingRoutes({ auth, bookings }) {
  const router = Router();
  router.use(authenticate(auth));
  router.get("/me", async (req, res) => res.json((await bookings.forUser(req.user.id)).map(bookingJson)));
  router.post("/:id/cancel", async (req, res) => {
    res.json(bookingJson(await bookings.cancel(req.user.id, req.params.id)));
  });
  return router;
}
