// Domain errors. Each carries the HTTP status that describes it.
export class DomainError extends Error {
  status = 400;

  constructor(message) {
    super(message);
    this.name = this.constructor.name;
  }
}
export class AuthenticationError extends DomainError { status = 401; }
export class ForbiddenError extends DomainError { status = 403; }
export class NotFoundError extends DomainError { status = 404; }
export class ConflictError extends DomainError { status = 409; }
export class ValidationError extends DomainError { status = 422; }

/** Thrown by repositories when a unique index is violated. */
export class DuplicateKeyError extends Error {}
