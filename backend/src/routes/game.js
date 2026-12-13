import { Router } from "express";
import { authenticate } from "../middleware/auth";


const router = Router();
router.use(authenticate);

router.get("/:id", getGame);

router.get("/next", getNextGame);

export default router;
