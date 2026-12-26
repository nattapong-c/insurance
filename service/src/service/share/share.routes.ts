import { Router } from "express";
import rateLimit from "express-rate-limit";
import { handleToken } from "../../middleware/authen";
import { createPdfLink, downloadSharedPdf } from "./share.controller";

const router = (module.exports = Router());

const pdfRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "too many pdf requests, please try again later" }
});

router.post("/pdf-link", handleToken, createPdfLink);
router.get("/pdf/:token", pdfRateLimiter, downloadSharedPdf);
