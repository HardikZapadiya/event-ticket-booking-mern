import mongoose from "mongoose";
import { DuplicateKeyError } from "../../errors.js";

/** Plain object with a string `id`, or null. Works with lean() results. */
export function toPlain(doc) {
  if (!doc) return null;
  const { _id, __v, ...rest } = doc;
  const plain = { id: String(_id), ...rest };
  for (const key of ["userId", "eventId"]) if (plain[key]) plain[key] = String(plain[key]);
  return plain;
}

/** A malformed id can never match a document, so treat it as "not found". */
export const validId = (id) => typeof id === "string" && mongoose.isValidObjectId(id);

/** Turns Mongo's duplicate key error (code 11000) into our own type. */
export async function mapDuplicate(action) {
  try {
    return await action();
  } catch (error) {
    if (error?.code === 11000) throw new DuplicateKeyError(Object.keys(error.keyPattern ?? {}).join(","));
    throw error;
  }
}

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
