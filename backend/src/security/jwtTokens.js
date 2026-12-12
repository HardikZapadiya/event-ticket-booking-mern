import jwt from "jsonwebtoken";
import { AuthenticationError } from "../errors.js";

export function createJwtTokens(secret, expiresIn = "8h") {
  return {
    sign: (userId) => jwt.sign({ sub: userId }, secret, { expiresIn, algorithm: "HS256" }),
    verify(token) {
      try {
        return jwt.verify(token, secret, { algorithms: ["HS256"] }).sub;
      } catch {
        throw new AuthenticationError("Invalid or expired token");
      }
    },
  };
}
