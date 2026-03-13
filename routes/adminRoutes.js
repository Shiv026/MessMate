import Router from "express";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { getAdminDashboardStats } from "../controllers/adminDashboardController.js";
import {
  getMonthlySettlements,
  getRefundLogs,
  exportSettlementsCsv,
} from "../controllers/adminFinanceController.js";

const router = Router();

router.use(requireAuth, requireAdmin)

router.get("/dashboard", getAdminDashboardStats);
router.get("/finance/settlements", getMonthlySettlements);
router.get("/finance/refunds", getRefundLogs);
router.get("/finance/export", exportSettlementsCsv);

export default router;