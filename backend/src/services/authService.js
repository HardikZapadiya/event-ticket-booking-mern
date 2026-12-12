import { AuthenticationError, ConflictError, DuplicateKeyError, ValidationError } from "../errors.js";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MIN_PASSWORD_LENGTH = 8;

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

export class AuthService {
  /** `hasher` and `tokens` are injected so the rules are testable without crypto or JWT. */
  constructor({ users, hasher, tokens }) {
    Object.assign(this, { users, hasher, tokens });
  }

  async register({ name, email, password, role = "user" }) {
    if (typeof name !== "string" || !name.trim()) throw new ValidationError("Name is required");
    if (typeof email !== "string" || !EMAIL.test(email.trim())) throw new ValidationError("Enter a valid email address");
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    try {
      const user = await this.users.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: await this.hasher.hash(password),
        role,
      });
      return publicUser(user);
    } catch (error) {
      if (error instanceof DuplicateKeyError) throw new ConflictError("That email is already registered");
      throw error;
    }
  }

  async login(email, password) {
    const user = typeof email === "string" && typeof password === "string"
      ? await this.users.findByEmail(email.trim().toLowerCase())
      : null;
    // One message for both failures, so the response never reveals which emails exist.
    if (!user || !(await this.hasher.verify(password, user.passwordHash))) {
      throw new AuthenticationError("Invalid email or password");
    }
    return { token: this.tokens.sign(user.id), user: publicUser(user) };
  }

  async userFromToken(token) {
    const user = await this.users.findById(this.tokens.verify(token));
    if (!user) throw new AuthenticationError("User no longer exists");
    return publicUser(user);
  }
}
