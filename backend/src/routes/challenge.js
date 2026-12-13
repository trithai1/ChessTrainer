import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { getNextChallenge, submitMove } from "../controllers/challenge";


const router = Router();
router.use(authenticate);

router.get("/getNextChallenge", getNextChallenge);

router.post("/submitMove", submitMove);

export default router;
