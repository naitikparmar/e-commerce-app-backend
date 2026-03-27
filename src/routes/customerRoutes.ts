import { Router } from "express";
import * as customerController from "../controllers/customerController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/products", customerController.listProducts);
router.get("/products/:productId", customerController.productDetails);

router.use(requireAuth, requireRole(["customer"]));

router.get("/cart", customerController.getCart);
router.post("/cart/items", customerController.addCartItem);
router.put("/cart/items/:productId", customerController.updateCartItem);
router.delete("/cart/items/:productId", customerController.removeCartItem);
router.post("/orders/checkout", customerController.checkout);
router.get("/orders/my", customerController.myOrders);

export default router;
