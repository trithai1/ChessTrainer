import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { getCurrentChallenge, gotoNextChallenge, submitMove } from "../controllers/challenge.js";


const router = Router();
router.use(authenticate);

router.get("/getCurrentChallenge", getCurrentChallenge);

router.post("/gotoNextChallenge", gotoNextChallenge);

router.post("/submitMove", submitMove);

export default router;
