import "dotenv/config";
import express from "express";
import cors from "cors";
import pino from "pino";
import { router } from "./routes.js";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const WEB_ORIGIN = process.env.WEB_ORIGIN || "http://localhost:5173";

const app = express();
const logger = pino({ transport: { target: "pino-pretty" } });

app.use(cors({ origin: WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/", router);

app.use((err: any, _req: any, res: any, _next: any) => {
  logger.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal Server Error" });
});

app.listen(PORT, () => {
  logger.info(`API listening on http://localhost:${PORT}`);
});
