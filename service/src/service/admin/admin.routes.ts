import { Router } from "express";
import rateLimit from "express-rate-limit";
import { login, current } from "./admin.controller";
import { handleToken } from "../../middleware/authen";

const router = (module.exports = Router());

const loginRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "too many login attempts, please try again later" }
});

router.post("/login", loginRateLimiter, login);
router.get("/current", handleToken, current);
