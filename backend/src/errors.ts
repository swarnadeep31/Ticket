/**
 * Domain errors. Each carries the HTTP status it maps to, so the error
 * handler can translate them without the services knowing about HTTP.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** Optional machine-readable context (e.g. timestamps) returned as `details`. */
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 400, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401);
  }
}

export class PaymentRequiredError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 402, details);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string) {
    super(message, 503);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 409, details);
  }
}
