import test from "node:test";
import assert from "node:assert/strict";
import { AuthService } from "../../src/services/authService.js";
import { AuthenticationError, ConflictError, ValidationError } from "../../src/errors.js";
import { InMemoryUserRepository, fakeHasher, fakeTokens } from "../helpers/fakes.js";

const setup = () => {
  const users = new InMemoryUserRepository();
  return { users, auth: new AuthService({ users, hasher: fakeHasher, tokens: fakeTokens }) };
};
const asha = { name: "Asha", email: "asha@example.com", password: "password123" };

test("register creates a regular user and never exposes the password hash", async () => {
  const { auth } = setup();
  const user = await auth.register(asha);
  assert.equal(user.role, "user");
  assert.equal(user.email, "asha@example.com");
  assert.equal("passwordHash" in user, false);
});

test("the password is stored hashed", async () => {
  const { auth, users } = setup();
  await auth.register(asha);
  assert.notEqual(users.users[0].passwordHash, "password123");
});

test("email must be unique, ignoring case", async () => {
  const { auth } = setup();
  await auth.register(asha);
  await assert.rejects(auth.register({ ...asha, email: "ASHA@example.com" }), ConflictError);
});

for (const [label, patch] of [
  ["blank name", { name: " " }],
  ["bad email", { email: "nope" }],
  ["short password", { password: "short" }],
  ["non-string name", { name: 5 }],
]) {
  test(`register rejects ${label}`, async () => {
    await assert.rejects(setup().auth.register({ ...asha, ...patch }), ValidationError);
  });
}

test("login returns a token that identifies the user", async () => {
  const { auth } = setup();
  const registered = await auth.register(asha);
  const { token, user } = await auth.login(asha.email, asha.password);
  assert.equal(user.id, registered.id);
  assert.equal((await auth.userFromToken(token)).id, registered.id);
});

test("a wrong password and an unknown email fail with the same message", async () => {
  const { auth } = setup();
  await auth.register(asha);
  for (const [email, password] of [[asha.email, "wrong-password"], ["who@example.com", "password123"]]) {
    await assert.rejects(auth.login(email, password), { name: "AuthenticationError", message: "Invalid email or password" });
  }
});

test("an invalid token is rejected", async () => {
  await assert.rejects(setup().auth.userFromToken("garbage"), AuthenticationError);
});
