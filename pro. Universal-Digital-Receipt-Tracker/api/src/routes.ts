import { Router } from "express";
import { googleAuthRouter } from "./services/google/auth.js";
import { outlookAuthRouter } from "./services/outlook/auth.js";
import { receiptsRouter } from "./web/receiptsController.js";
import { settingsRouter } from "./web/settingsController.js";
import { scanRouter } from "./web/scanController.js";
import { authRouter } from "./web/authController.js";

export const router = Router();

router.use("/auth/google", googleAuthRouter);
router.use("/auth/outlook", outlookAuthRouter);
router.use("/api", authRouter);
router.use("/api", receiptsRouter);
router.use("/api", settingsRouter);
router.use("/api", scanRouter);
