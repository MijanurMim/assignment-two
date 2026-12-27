import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../../config/index.js";
import { pool } from "../../db/index.js";
import type { IAuthUser } from "../../types/index.js";
import AppError from "../../utils/AppError.js";
import type { ILogin, ISignup } from "./auth.interface.js";

const SALT_ROUNDS = 10;

const signupUserIntoDB = async (payload: ISignup) => {
  const { name, email, password, role } = payload;

  const existing = await pool.query(
    `SELECT id FROM users WHERE LOWER(email) = LOWER($1)`,
    [email],
  );
  if (existing.rowCount) {
    throw new AppError(409, "Email already registered");
  }

  const hashPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // If two signups race past the check above, the unique index still returns 409
  const result = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashPassword, role],
  );
  return result.rows[0];
};

const loginUserIntoDB = async (payload: ILogin) => {
  const { email, password } = payload;

  const result = await pool.query(
    `SELECT id, name, email, role, password FROM users WHERE LOWER(email) = LOWER($1)`,
    [email],
  );
  const user = result.rows[0];

  // Same message for both cases, so nobody can find out which emails are registered
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload: IAuthUser = { id: user.id, role: user.role };
  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in,
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
