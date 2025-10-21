import { Router } from "express";
import { prisma } from "../db.js";
import jwt from "jsonwebtoken";

export const receiptsRouter = Router();

function requireUser(req:any) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
  const data = jwt.verify(token, process.env.JWT_SECRET || "secret") as any;
  return data.uid as string;
}

receiptsRouter.get("/receipts", async (req, res) => {
  try {
    const uid = requireUser(req);
    const { from, to, category } = req.query as any;
    const where: any = { userId: uid };
    if (from || to) {
      where.receivedAt = {};
      if (from) where.receivedAt.gte = new Date(from);
      if (to) where.receivedAt.lte = new Date(to);
    }
    if (category) where.category = String(category);

    const receipts = await prisma.receipt.findMany({ where, orderBy: { receivedAt: "desc" } });
    res.json({ receipts });
  } catch (e:any) {
    res.status(400).json({ error: e.message });
  }
});

receiptsRouter.get("/reports/summary", async (req, res) => {
  try {
    const uid = requireUser(req);
    const { from, to } = req.query as any;
    const where: any = { userId: uid };
    if (from || to) {
      where.receivedAt = {};
      if (from) where.receivedAt.gte = new Date(from);
      if (to) where.receivedAt.lte = new Date(to);
    }
    // Aggregate by month and category (simple JS, not SQL GROUP BY for brevity)
    const rows = await prisma.receipt.findMany({ where });
    const byCat: Record<string, number> = {};
    const byMonth: Record<string, number> = {};
    for (const r of rows) {
      const cat = r.category || "Other";
      const amt = Number(r.total || 0);
      byCat[cat] = (byCat[cat] || 0) + amt;
      const dt = r.receivedAt ? new Date(r.receivedAt) : new Date();
      const key = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}`;
      byMonth[key] = (byMonth[key] || 0) + amt;
    }
    res.json({ byCat, byMonth, count: rows.length, total: rows.reduce((s,r)=>s+Number(r.total||0), 0) });
  } catch (e:any) {
    res.status(400).json({ error: e.message });
  }
});
