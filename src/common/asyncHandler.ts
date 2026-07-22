import { NextFunction, Request, Response } from "express";

/** An Express request handler that may return a Promise. */
type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/**
 * Wraps an async Express route handler so that any rejected Promise is
 * forwarded to `next(err)` instead of crashing the process or hanging
 * the request. Use this on every controller function.
 */
export function asyncHandler(fn: AsyncRequestHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}

export default asyncHandler;
