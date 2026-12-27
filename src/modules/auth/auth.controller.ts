import type { Request, Response } from "express";
import sendResponse from "../../utils/sencResponse.js";
import validate from "../../utils/validate.js";
import { authService } from "./auth.service.js";
import { loginSchema, signupSchema } from "./auth.validation.js";

const signupUser = async (req: Request, res: Response) => {
  const payload = validate(signupSchema, req.body);
  const result = await authService.signupUserIntoDB(payload);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "User registered successfully",
    data: result,
  });
};

const loginUser = async (req: Request, res: Response) => {
  const payload = validate(loginSchema, req.body);
  const result = await authService.loginUserIntoDB(payload);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const authController = {
  signupUser,
  loginUser,
};
