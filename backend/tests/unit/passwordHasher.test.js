import test from "node:test";
import assert from "node:assert/strict";
import { scryptHasher } from "../../src/security/passwordHasher.js";

test("hashes differ per call but both verify", async () => {
  const [a, b] = await Promise.all([scryptHasher.hash("secret-pass"), scryptHasher.hash("secret-pass")]);
  assert.notEqual(a, b);
  assert.ok(await scryptHasher.verify("secret-pass", a));
  assert.ok(await scryptHasher.verify("secret-pass", b));
});

test("a wrong password or a malformed hash does not verify", async () => {
  const stored = await scryptHasher.hash("secret-pass");
  assert.equal(await scryptHasher.verify("other-pass", stored), false);
  assert.equal(await scryptHasher.verify("secret-pass", "not-a-hash"), false);
});
