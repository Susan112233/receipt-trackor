import { Router } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../db.js";
import { encrypt } from "../utils/crypto.js";
import { ensureRepeatableJobs, frequencyToMs, scanQueue } from "../services/scheduler.js";

export const settingsRouter = Router();

function requireUser(req:any) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
  const data = jwt.verify(token, process.env.JWT_SECRET || "secret") as any;
  return data.uid as string;
}

settingsRouter.get("/settings", async (req, res) => {
  const uid = requireUser(req);
  const user = await prisma.user.findUnique({ where: { id: uid }, include: { accounts: true } });
  res.json({ user });
});

settingsRouter.post("/settings/frequency", async (req, res) => {
  const uid = requireUser(req);
  const freq = String(req.body.frequency || "weekly");
  await prisma.user.update({ where: { id: uid }, data: { scanFrequency: freq } });
  await ensureRepeatableJobs();
  res.json({ ok: true });
});

settingsRouter.post("/settings/imap", async (req, res) => {
  const uid = requireUser(req);
  const { host, username, password } = req.body;
  const acc = await prisma.account.create({
    data: {
      userId: uid,
      type: "imap",
      provider: "imap",
      emailAddress: username,
      imapHost: host,
      imapUser: username,
      imapPassEnc: encrypt(password),
    }
  });
  res.json({ account: acc });
});
