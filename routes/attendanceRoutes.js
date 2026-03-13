import Router from "express";
import processQrScan from "../controllers/attendanceController.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = Router();

router.post("/scan", requireAuth, requireAdmin, processQrScan);

export default router;