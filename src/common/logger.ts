/**
 * Minimal structured logger. Replace with a full logging library (winston/pino)
 * if/when one is added as a dependency; the interface here is kept intentionally
 * small so that swap is a drop-in change.
 */

type LogMeta = Record<string, unknown> | undefined;

function format(level: string, message: string, meta: LogMeta): string {
  const timestamp = new Date().toISOString();
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : "";
  return `[${timestamp}] [${level}] ${message}${metaStr}`;
}

export const logger = {
  /** Informational messages about normal operation (e.g. successful requests). */
  info(message: string, meta?: LogMeta): void {
    console.log(format("INFO", message, meta));
  },
  /** Warnings about recoverable, unexpected situations. */
  warn(message: string, meta?: LogMeta): void {
    console.warn(format("WARN", message, meta));
  },
  /** Errors, including stack traces when available. */
  error(message: string, meta?: LogMeta): void {
    console.error(format("ERROR", message, meta));
  },
  /** Verbose debugging output; safe to disable in production. */
  debug(message: string, meta?: LogMeta): void {
    if (process.env["NODE_ENV"] !== "production") {
      console.debug(format("DEBUG", message, meta));
    }
  },
};

export default logger;
