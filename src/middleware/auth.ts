import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/index.js";
import { USER_ROLE, type IAuthUser, type Role } from "../types/index.js";
import AppError from "../utils/AppError.js";

const verifyToken = (token: string): IAuthUser => {
  try {
    const decode = jwt.verify(token, config.jwt_secret, {
      algorithms: ["HS256"],
    });
    if (
      typeof decode === "object" &&
      Number.isInteger(decode.id) &&
      Object.hasOwn(USER_ROLE, decode.role)
    ) {
      return { id: decode.id, role: decode.role };
    }
  } catch {}
  throw new AppError(401, "Invalid or expired token");
};

const auth = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization
      ?.replace(/^Bearer(\s+|$)/i, "")
      .trim();
    if (!token) {
      throw new AppError(401, "Unauthorized access, token is missing");
    }

    const user = verifyToken(token);

    if (roles.length && !roles.includes(user.role)) {
      throw new AppError(
        403,
        "You do not have permission to perform this action",
      );
    }

    req.user = user;
    next();
  };
};

export default auth;
