import { Client } from "@microsoft/microsoft-graph-client";
import "isomorphic-fetch";
import { Account } from "@prisma/client";
import { decrypt } from "../../utils/crypto.js";

export function getGraphClient(account: Account) {
  const accessToken = account.accessTokenEnc ? decrypt(account.accessTokenEnc) : "";
  const client = Client.init({
    authProvider: (done) => done(null, accessToken),
  });
  return client;
}

export async function listLikelyReceiptMessages(account: Account, since: Date) {
  const client = getGraphClient(account);
  const search = "receipt OR invoice OR order OR payment OR bill";
  const messages = await client.api("/me/messages")
    .top(50)
    .search(search)
    .orderby("receivedDateTime DESC")
    .get();
  return messages.value || [];
}
