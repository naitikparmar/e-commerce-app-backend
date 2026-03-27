import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import * as authController from "../controllers/authController.js";

const router = Router();
router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/me", requireAuth, (req: AuthRequest, res) => authController.me(req, res));
router.put("/me", requireAuth, (req: AuthRequest, res) => authController.updateMe(req, res));
router.get("/verify-email", authController.verifyEmail);
router.post("/resend-verification", authController.resendVerification);

export default router;
