import Router from "express";
import { getTodaysMeals, toggleMealStatus } from "../controllers/userController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/meals/today", requireAuth, getTodaysMeals);
router.post("/meals/status", requireAuth, toggleMealStatus);

export default router;