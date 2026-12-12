import { randomBytes } from "node:crypto";

export const config = {
  port: Number(process.env.PORT) || 8000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/stubhouse",
  // Without JWT_SECRET a random one is used, so logins end when the server restarts.
  jwtSecret: process.env.JWT_SECRET || randomBytes(32).toString("hex"),
};
