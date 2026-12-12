import { ValidationError } from "../errors.js";

const MAX_COUNT = 1_000_000;

/** Accepts real integers only: no floats, numeric strings or booleans. */
export function wholeNumber(value, label, minimum) {
  if (!Number.isInteger(value) || value < minimum || value > MAX_COUNT) {
    throw new ValidationError(`${label} must be a whole number between ${minimum} and ${MAX_COUNT}`);
  }
  return value;
}

/** Parses an ISO date and time that carries a timezone, e.g. 2030-01-01T10:00:00Z. */
export function parseInstant(text) {
  if (typeof text !== "string" || !/(Z|[+-]\d{2}:\d{2})$/i.test(text) || Number.isNaN(Date.parse(text))) {
    throw new ValidationError("Date and time must be ISO 8601 with a timezone");
  }
  return new Date(text);
}
