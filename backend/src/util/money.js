import { ValidationError } from "../errors.js";

export const MAX_PRICE = 10_000_000;

/** Rupees (what people type) to whole paise (what we store), avoiding float drift. */
export function toPaise(rupees) {
  if (typeof rupees !== "number" || !Number.isFinite(rupees) || rupees < 0 || rupees > MAX_PRICE) {
    throw new ValidationError("Price must be a number between 0 and 1,00,00,000");
  }
  const paise = Math.round(rupees * 100);
  if (Math.abs(rupees * 100 - paise) > 1e-6) throw new ValidationError("Price can have at most two decimal places");
  return paise;
}

export const toRupees = (paise) => paise / 100;
