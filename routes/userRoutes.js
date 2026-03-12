import Router from "express";
import { getTodaysMeals, toggleMealStatus } from "../controllers/userController.js";

const router = Router();

router.get("/meals/today", getTodaysMeals);
router.post("/meals/status", toggleMealStatus);

export default router;