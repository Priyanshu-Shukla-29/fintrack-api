import { NextFunction, Request, Response } from "express";
import { AppError, ValidationError, isAppError } from "./errors";
import { logger } from "./logger";

/**
 * Centralized Express error-handling middleware. Mount this last, after all
 * routes. Translates {@link AppError} subclasses into consistent JSON error
 * responses and logs unexpected (non-operational) errors for investigation.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
): void {
  if (isAppError(err)) {
    if (!(err instanceof AppError) || err.statusCode >= 500) {
      logger.error(err.message, { path: req.path, method: req.method, stack: err.stack });
    } else {
      logger.warn(err.message, { path: req.path, method: req.method, code: err.code });
    }

    const body: Record<string, unknown> = {
      error: { code: err.code, message: err.message },
    };
    if (err instanceof ValidationError && err.details) {
      (body["error"] as Record<string, unknown>)["details"] = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  // Mongoose validation errors that slipped through without being wrapped.
  if (err instanceof Error && err.name === "ValidationError") {
    logger.warn("Mongoose validation error", { path: req.path, message: err.message });
    res.status(400).json({ error: { code: "VALIDATION_ERROR", message: err.message } });
    return;
  }

  const message = err instanceof Error ? err.message : "Unknown error";
  const stack = err instanceof Error ? err.stack : undefined;
  logger.error("Unhandled error", { path: req.path, method: req.method, message, stack });
  res
    .status(500)
    .json({ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." } });
}

export default errorHandler;
