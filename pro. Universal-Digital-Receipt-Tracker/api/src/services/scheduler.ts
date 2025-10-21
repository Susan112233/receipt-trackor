import { Queue, Worker, QueueScheduler } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "../db.js";
import { logger } from "../utils/logger.js";
import { scanUser } from "./receiptsService.js";

const connection = new IORedis({
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT || 6379),
});

export const scanQueue = new Queue("scan", { connection });
new QueueScheduler("scan", { connection });

export function frequencyToMs(freq: string) {
  switch (freq) {
    case "daily": return 24*60*60*1000;
    case "weekly": return 7*24*60*60*1000;
    case "monthly": return 30*24*60*60*1000;
    case "quarterly": return 90*24*60*60*1000;
    case "yearly": return 365*24*60*60*1000;
    default: return 7*24*60*60*1000;
  }
}

export async function ensureRepeatableJobs() {
  const users = await prisma.user.findMany();
  for (const u of users) {
    const every = frequencyToMs(u.scanFrequency || "weekly");
    await scanQueue.add("scan-user", { uid: u.id }, { repeat: { every } });
  }
}

new Worker("scan", async (job) => {
  if (job.name === "scan-user") {
    const uid = (job.data as any).uid as string;
    await scanUser(uid);
  }
}, { connection }).on("failed", (job, err) => {
  logger.error({ jobId: job.id, err }, "Job failed");
});
