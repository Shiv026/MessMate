import Router from "express";
import { getMyWalletHistory, getTodaysMeals, toggleMealStatus } from "../controllers/userController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/meals/today", requireAuth, getTodaysMeals);
router.get("/meals/wallet", requireAuth, getMyWalletHistory);
router.post("/meals/status", requireAuth, toggleMealStatus);

export default router;