import { Router } from "express";
import jwt from "jsonwebtoken";
import { scanUser } from "../services/receiptsService.js";

export const scanRouter = Router();

function requireUser(req:any) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
  const data = jwt.verify(token, process.env.JWT_SECRET || "secret") as any;
  return data.uid as string;
}

scanRouter.post("/scan/now", async (req, res) => {
  const uid = requireUser(req);
  await scanUser(uid);
  res.json({ ok: true });
});
