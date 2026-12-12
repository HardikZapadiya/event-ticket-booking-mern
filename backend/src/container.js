// Composition root: the one place that picks concrete implementations.
import { MongoBookingRepository } from "./repositories/mongo/bookingRepository.js";
import { MongoEventRepository } from "./repositories/mongo/eventRepository.js";
import { MongoUserRepository } from "./repositories/mongo/userRepository.js";
import { createJwtTokens } from "./security/jwtTokens.js";
import { scryptHasher } from "./security/passwordHasher.js";
import { AuthService } from "./services/authService.js";
import { BookingService } from "./services/bookingService.js";
import { EventService } from "./services/eventService.js";

export function buildServices({ jwtSecret, clock = () => new Date() }) {
  const users = new MongoUserRepository();
  const events = new MongoEventRepository();
  const bookings = new MongoBookingRepository();
  return {
    auth: new AuthService({ users, hasher: scryptHasher, tokens: createJwtTokens(jwtSecret) }),
    events: new EventService({ events, bookings, clock }),
    bookings: new BookingService({ events, bookings, clock }),
  };
}
