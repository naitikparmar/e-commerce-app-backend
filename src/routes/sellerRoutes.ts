import { Router } from "express";
import * as sellerController from "../controllers/sellerController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole(["seller"]));
router.get("/products", sellerController.listProducts);
router.post("/products", sellerController.createProduct);
router.put("/products/:id", sellerController.updateProduct);
router.delete("/products/:id", sellerController.deleteProduct);

export default router;
