import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db.js";
import env from "../../config/env.js";
import type { AuthUser } from "../../types/index.js";
import AppError from "../../utils/AppError.js";
import type { LoginInput, SignupInput } from "./auth.validation.js";

const SALT_ROUNDS = 10;

const signup = async ({ name, email, password, role }: SignupInput) => {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Letting the unique index decide is safe even if two signups race.
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT DO NOTHING
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );
  if (result.rowCount === 0) {
    throw new AppError(409, "Email is already registered");
  }
  return result.rows[0];
};

const login = async ({ email, password }: LoginInput) => {
  const result = await pool.query(
    `SELECT id, name, email, password, role
     FROM users WHERE LOWER(email) = LOWER($1)`,
    [email],
  );
  const user = result.rows[0];

  // Same message for both cases, so callers can't find out which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, "Invalid email or password");
  }

  const payload: AuthUser = { id: user.id, role: user.role };
  const token = jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const authService = { signup, login };
