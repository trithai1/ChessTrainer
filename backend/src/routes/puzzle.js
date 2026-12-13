import { Router } from "express";
import { authenticate } from "../middleware/auth";


const router = Router();
router.use(authenticate);

router.get("/:id", getPuzzle);

router.get("/next", getNextPuzzle);

export default router;