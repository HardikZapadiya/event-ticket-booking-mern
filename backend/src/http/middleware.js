import { DomainError, ForbiddenError, AuthenticationError } from "../errors.js";

export const authenticate = (auth) => async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) throw new AuthenticationError("Please log in");
  req.user = await auth.userFromToken(token);
  next();
};

export const requireAdmin = (req, _res, next) => {
  if (req.user.role !== "admin") throw new ForbiddenError("Admin access required");
  next();
};

export const notFound = (_req, res) => res.status(404).json({ detail: "Not found" });

// Express 5 forwards errors thrown in async handlers here. Four arguments mark it as an error handler.
export function errorHandler(error, _req, res, _next) {
  if (error instanceof DomainError) return res.status(error.status).json({ detail: error.message });
  if (error.type === "entity.parse.failed") return res.status(400).json({ detail: "Request body is not valid JSON" });
  console.error(error);
  res.status(500).json({ detail: "Something went wrong on our side" });
}
