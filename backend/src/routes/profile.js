import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { getProfile, createProfile } from "../controllers/profile.js";


const router = Router();
router.use(authenticate);

router.get("/me", getProfile);

router.post("/", createProfile);

export default router;
