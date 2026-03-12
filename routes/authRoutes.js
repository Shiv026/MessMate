import Router from "express";
import { registerUser, signInUser } from "../controllers/authController.js";

const router = Router();

router.post("/register", registerUser);
router.post("/signin", signInUser);

export default router;