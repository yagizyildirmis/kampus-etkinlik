import { Router } from "express";
import { login, me, register } from "../controllers/auth-controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

// app.js "/auth" önekini verir: /register aslında /auth/register
router.post("/register", register);
router.post("/login", login);
router.get("/me", auth, me); // önce token kontrolü, sonra me

export default router;
