/**
 * Base class for all operational (expected) application errors.
 * Operational errors are safe to expose (partially) to API clients and are
 * distinguished from unexpected programmer errors/bugs.
 */
export class AppError extends Error {
  /** HTTP status code to send to the client. */
  public readonly statusCode: number;
  /** Machine-readable error code for client-side branching. */
  public readonly code: string;
  /** Marks this error as anticipated/handled (vs. a crash-worthy bug). */
  public readonly isOperational: boolean = true;

  constructor(message: string, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

/** 400 - Input failed validation. */
export class ValidationError extends AppError {
  /** Field-level validation error details, if available. */
  public readonly details: Record<string, string> | undefined;

  constructor(message = "Validation failed", details?: Record<string, string>) {
    super(message, 400, "VALIDATION_ERROR");
    this.details = details;
  }
}

/** 401 - Caller could not be authenticated. */
export class UnauthenticatedError extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "UNAUTHENTICATED");
  }
}

/** 403 - Caller is authenticated but not allowed to perform the action. */
export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(message, 403, "FORBIDDEN");
  }
}

/** 404 - Requested resource does not exist (or is not visible to this caller). */
export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(message, 404, "NOT_FOUND");
  }
}

/** Type guard for operational errors produced intentionally by the application. */
export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}
