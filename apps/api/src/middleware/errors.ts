import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = Number(error?.status) || 500;
  const message = status >= 500 ? "An unexpected server error occurred" : String(error.message);
  if (status >= 500) console.error(error);
  res.status(status).json({ error: { code: status >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR", message } });
};
