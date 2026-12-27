import { Router } from "express";
import validate from "../../middleware/validate.middleware.js";
import { authController } from "./auth.controller.js";
import { loginSchema, signupSchema } from "./auth.validation.js";

const router = Router();

// /api/v1/auth
router.post("/signup", validate("body", signupSchema), authController.signup);
router.post("/login", validate("body", loginSchema), authController.login);

export const authRoute = router;
