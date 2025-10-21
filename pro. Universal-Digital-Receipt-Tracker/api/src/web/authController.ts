import { Router } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";

export const authRouter = Router();

authRouter.get("/me", async (req, res) => {
  // Allow passing token in Authorization header "Bearer ..."
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const data = jwt.verify(token, process.env.JWT_SECRET || "secret") as any;
    const user = await prisma.user.findUnique({ where: { id: data.uid } });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ id: user.id, email: user.email, name: user.name, scanFrequency: user.scanFrequency });
  } catch (e:any) {
    res.status(401).json({ error: e.message });
  }
});

authRouter.post("/demo", async (_req, res) => {
  const user = await prisma.user.findFirst({ where: { email: "demo@udrt.local" } });
  if (!user) return res.status(400).json({ error: "Run seed first" });
  const token = jwt.sign({ uid: user.id, email: user.email }, process.env.JWT_SECRET || "secret", { expiresIn: "7d" });
  res.json({ token });
});
