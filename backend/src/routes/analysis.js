import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { requestAnalysis } from "../controllers/analysis.js";

const router = Router();
router.use(authenticate);

router.get("/", requestAnalysis);

export default router;
