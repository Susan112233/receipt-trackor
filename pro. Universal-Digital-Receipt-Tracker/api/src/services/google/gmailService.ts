import { google } from "googleapis";
import { decrypt } from "../../utils/crypto.js";
import { Account } from "@prisma/client";

export function getOAuth2Client(account: Account) {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  const oAuth2 = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);
  if (account.accessTokenEnc) {
    oAuth2.setCredentials({
      access_token: decrypt(account.accessTokenEnc),
      refresh_token: account.refreshTokenEnc ? decrypt(account.refreshTokenEnc) : undefined,
    });
  }
  return oAuth2;
}

export async function listLikelyReceiptMessages(account: Account, since: Date) {
  const auth = getOAuth2Client(account);
  const gmail = google.gmail({ version: "v1", auth });
  const newer = Math.floor(since.getTime()/1000);
  const query = `newer_than:365d (receipt OR invoice OR order OR payment OR "order confirmation" OR "your order" OR bill)`;

  const list = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults: 50,
  });

  const messages = list.data.messages || [];
  const full = [];
  for (const m of messages) {
    const msg = await gmail.users.messages.get({ userId: "me", id: m.id! });
    full.push(msg.data);
  }
  return full;
}

export function decodeBody(part: any): string {
  const bodyData = part?.body?.data;
  if (!bodyData) return "";
  const buff = Buffer.from(bodyData, "base64");
  return buff.toString("utf8");
}
