import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
const KEY_LENGTH = 64;

/** scrypt from node:crypto: no native addon to compile, and salted per password. */
export const scryptHasher = {
  async hash(password) {
    const salt = randomBytes(16);
    const key = await derive(password, salt, KEY_LENGTH);
    return `${salt.toString("hex")}:${key.toString("hex")}`;
  },

  async verify(password, stored) {
    const [saltHex, keyHex] = stored.split(":");
    if (!saltHex || !keyHex) return false;
    const expected = Buffer.from(keyHex, "hex");
    const actual = await derive(password, Buffer.from(saltHex, "hex"), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  },
};
