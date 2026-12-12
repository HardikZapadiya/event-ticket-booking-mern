import express from "express";
import { errorHandler, notFound } from "./http/middleware.js";
import { authRoutes, bookingRoutes, eventRoutes } from "./http/routes.js";

export function createApp(services) {
  const app = express();
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/auth", authRoutes(services));
  app.use("/api/events", eventRoutes(services));
  app.use("/api/bookings", bookingRoutes(services));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
