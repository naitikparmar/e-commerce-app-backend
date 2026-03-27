import { Router } from "express";
import * as adminController from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole(["admin"]));
router.get("/dashboard", adminController.dashboard);
router.get("/users", adminController.users);
router.get("/products", adminController.products);
router.get("/transactions", adminController.transactions);
router.post("/sellers", adminController.createSeller);

export default router;
