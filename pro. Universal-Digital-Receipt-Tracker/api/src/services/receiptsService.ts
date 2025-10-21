import { prisma } from "../db.js";
import { Account } from "@prisma/client";
import { listLikelyReceiptMessages as listGmail } from "./google/gmailService.js";
import { listLikelyReceiptMessages as listGraph } from "./outlook/graphService.js";
import { listLikelyReceiptMessages as listImap } from "./imap/imapService.js";
import { heuristicExtract } from "./parser/extract.js";
import { extractTextFromHtml } from "./parser/html.js";
import { extractTextFromPdf } from "./parser/pdf.js";
import { simpleParser } from "mailparser";
import { logger } from "../utils/logger.js";
import { openAIExtract } from "./parser/openaiExtractor.js";

type ProviderMessage = any;

async function toPlainTextFromGmail(msg: any): Promise<{subject: string, from: string, receivedAt: Date, text: string}> {
  const headers = Object.fromEntries((msg.payload?.headers || []).map((h:any) => [h.name.toLowerCase(), h.value]));
  const subject = headers["subject"] || "";
  const from = headers["from"] || "";
  const receivedAt = msg.internalDate ? new Date(Number(msg.internalDate)) : new Date();
  let text = "";

  // Prefer text/plain part, else text/html, else decode body
  function findPart(part:any, mime:string) {
    if (!part) return null;
    if (part.mimeType === mime) return part;
    if (part.parts) {
      for (const p of part.parts) {
        const found = findPart(p, mime);
        if (found) return found;
      }
    }
    return null;
  }
  const plain = findPart(msg.payload, "text/plain");
  const html = findPart(msg.payload, "text/html");
  if (plain?.body?.data) {
    const buff = Buffer.from(plain.body.data, "base64");
    text = buff.toString("utf8");
  } else if (html?.body?.data) {
    const buff = Buffer.from(html.body.data, "base64");
    text = extractTextFromHtml(buff.toString("utf8"));
  } else if (msg.payload?.body?.data) {
    const buff = Buffer.from(msg.payload.body.data, "base64");
    text = buff.toString("utf8");
  }

  // Attachments (pdf) best-effort
  async function walkForPdf(part:any): Promise<string[]> {
    let out: string[] = [];
    if (!part) return out;
    if (part.filename && /\.pdf$/i.test(part.filename) && part.body?.attachmentId) {
      // Gmail attachment fetch needs Gmail API again; skipped for brevity in this student build.
    }
    if (part.parts) {
      for (const p of part.parts) out = out.concat(await walkForPdf(p));
    }
    return out;
  }
  await walkForPdf(msg.payload);

  return { subject, from, receivedAt, text };
}

async function toPlainTextFromGraph(msg: any): Promise<{subject: string, from: string, receivedAt: Date, text: string}> {
  const subject = msg.subject || "";
  const from = msg.from?.emailAddress?.address || "";
  const receivedAt = msg.receivedDateTime ? new Date(msg.receivedDateTime) : new Date();
  let text = msg.bodyPreview || "";
  if (msg.body?.contentType === "html" && msg.body?.content) {
    text = extractTextFromHtml(msg.body.content);
  } else if (msg.body?.content) {
    text = msg.body.content;
  }
  return { subject, from, receivedAt, text };
}

// IMAP uses raw source -> use mailparser
async function toPlainTextFromImap(msg: any): Promise<{subject: string, from: string, receivedAt: Date, text: string}> {
  const parsed = await simpleParser(msg.source);
  const subject = parsed.subject || "";
  const from = parsed.from?.text || "";
  const receivedAt = parsed.date || new Date();
  let text = parsed.text || "";
  if (!text && parsed.html) text = extractTextFromHtml(parsed.html);
  // Attachments PDF -> extract (optional for brevity)
  return { subject, from, receivedAt, text };
}

export async function scanAccount(account: Account, since: Date, userId: string) {
  let msgs: ProviderMessage[] = [];
  try {
    if (account.type === "gmail") msgs = await listGmail(account, since);
    else if (account.type === "outlook") msgs = await listGraph(account, since);
    else if (account.type === "imap") msgs = await listImap(account, since);
  } catch (e: any) {
    logger.error(e, "Failed to list messages");
    return;
  }

  for (const m of msgs) {
    try {
      let payload;
      if (account.type === "gmail") payload = await toPlainTextFromGmail(m);
      else if (account.type === "outlook") payload = await toPlainTextFromGraph(m);
      else payload = await toPlainTextFromImap(m);

      const h = heuristicExtract({ subject: payload.subject, from: payload.from, text: payload.text });
      let ai = null;
      try {
        ai = await openAIExtract(payload.text);
      } catch {}

      let aiObj: any = {};
      if (ai) {
        try { aiObj = JSON.parse(ai); } catch {}
      }

      const total = Number(aiObj.total ?? h.total ?? 0);
      const currency = aiObj.currency || h.currency || "USD";
      const merchant = aiObj.merchant || h.merchant || "Unknown";
      const category = aiObj.category || h.category || "Other";
      const lineItems = aiObj.items || h.items || [];

      await prisma.receipt.create({
        data: {
          userId,
          accountId: account.id,
          providerMessageId: (m.id || m.internetMessageId || null),
          subject: payload.subject,
          fromAddress: payload.from,
          receivedAt: payload.receivedAt,
          merchant, currency, category,
          total: isNaN(total) ? undefined : total,
          lineItems,
          rawText: payload.text.slice(0, 15000),
        }
      });
    } catch (e) {
      logger.error(e, "Parse/store failed for a message");
    }
  }

  await prisma.account.update({ where: { id: account.id }, data: { lastScannedAt: new Date() } });
}

export async function scanUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { accounts: true } });
  if (!user) return;
  const since = user.lastSyncedAt ? user.lastSyncedAt : new Date(Date.now() - 1000*60*60*24*90);
  for (const acc of user.accounts) {
    await scanAccount(acc, since, user.id);
  }
  await prisma.user.update({ where: { id: userId }, data: { lastSyncedAt: new Date() } });
}
