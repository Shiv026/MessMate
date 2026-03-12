import Router from "express";
import { requireAuth, requireAdmin } from '../middlewares/auth.js';
import { createMealSchedule } from '../controllers/mealController.js';

const router = Router();

router.post('/', requireAuth, requireAdmin, createMealSchedule);

export default router;