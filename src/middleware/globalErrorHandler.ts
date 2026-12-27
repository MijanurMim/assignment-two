import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/AppError.js";
import sendResponse from "../utils/sencResponse.js";

const toAppError = (err: any): AppError => {
  if (err instanceof AppError) {
    return err;
  }

  if (typeof err?.code === "string") {
    if (err.code === "23505") {
      return new AppError(409, "A record with this value already exists");
    }
    if (err.code === "23503") {
      return new AppError(404, "Related resource not found");
    }

    if (/^22\w{3}$/.test(err.code)) {
      return new AppError(400, "Invalid input");
    }
  }

  if (err?.status >= 400 && err?.status < 500) {
    return new AppError(
      err.status,
      err.type === "entity.parse.failed"
        ? "Invalid JSON body"
        : "Invalid request",
    );
  }

  return new AppError(500, "Internal Server Error");
};

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    return next(err);
  }

  const error = toAppError(err);
  if (error.statusCode === 500) {
    console.error(err);
  }

  sendResponse(res, {
    statusCode: error.statusCode,
    success: false,
    message: error.message,
    errors: error.errors,
  });
};

export default globalErrorHandler;
