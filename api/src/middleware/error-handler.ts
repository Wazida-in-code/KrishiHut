import type { NextFunction, Request, Response } from "express";

type ErrorWithStatus = {
  status?: number;
  statusCode?: number;
  message?: string;
};

/**
 * Centralized Express error handler.
 * Returns a consistent JSON error response and never exposes stack traces.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const error = (err ?? {}) as ErrorWithStatus;
  const rawStatus = typeof error.statusCode === "number" ? error.statusCode : error.status;
  const status = typeof rawStatus === "number" && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;

  // Preserve existing status codes; hide internal details for unexpected/server errors.
  const message =
    status >= 500
      ? "Internal server error."
      : typeof error.message === "string" && error.message.trim()
        ? error.message
        : "Request failed.";

  if (res.headersSent) {
    return;
  }

  return res.status(status).json({
    success: false,
    message,
    errors: [],
  });
}
