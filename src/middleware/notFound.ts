import type { Request } from "express";
import AppError from "../utils/AppError.js";

const notFound = (req: Request) => {
  throw new AppError(404, `Route not found: ${req.method} ${req.path}`);
};

export default notFound;
