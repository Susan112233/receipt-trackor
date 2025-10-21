import { ImapFlow } from "imapflow";
import { Account } from "@prisma/client";
import { decrypt } from "../../utils/crypto.js";

export async function listLikelyReceiptMessages(account: Account, since: Date) {
  if (!account.imapHost || !account.imapUser || !account.imapPassEnc) return [];
  const client = new ImapFlow({
    host: account.imapHost,
    port: 993,
    secure: true,
    auth: {
      user: account.imapUser,
      pass: decrypt(account.imapPassEnc),
    }
  });
  await client.connect();
  let lock = await client.getMailboxLock("INBOX");
  const msgs: any[] = [];
  try {
    // Search last 100 messages (simple approach)
    const seq = await client.search({ since, or: [
      { subject: "receipt" }, { subject: "invoice" }, { subject: "order" }, { subject: "payment" }, { subject: "bill" }
    ]});
    for await (let msg of client.fetch(seq.slice(-100), { envelope: true, source: true })) {
      msgs.push(msg);
    }
  } finally {
    lock.release();
    await client.logout();
  }
  return msgs;
}
