import { Router } from "express";
import jwt from "jsonwebtoken";
import { ConfidentialClientApplication } from "@azure/msal-node";
import { Client } from "@microsoft/microsoft-graph-client";
import { prisma } from "../../db.js";
import { encrypt } from "../../utils/crypto.js";

const router = Router();

function getMsal() {
  const { MS_CLIENT_ID, MS_CLIENT_SECRET, MS_TENANT_ID, MS_REDIRECT_URI } = process.env;
  if (!MS_CLIENT_ID || !MS_CLIENT_SECRET || !MS_REDIRECT_URI) throw new Error("MS OAuth env missing");
  return new ConfidentialClientApplication({
    auth: {
      clientId: MS_CLIENT_ID,
      authority: `https://login.microsoftonline.com/${MS_TENANT_ID || "common"}`,
      clientSecret: MS_CLIENT_SECRET,
    }
  });
}

const scopes = ["openid", "email", "offline_access", "https://graph.microsoft.com/Mail.Read"];

router.get("/", async (req, res) => {
  const msal = getMsal();
  const authCodeUrl = await msal.getAuthCodeUrl({
    scopes,
    redirectUri: process.env.MS_REDIRECT_URI!,
  });
  res.json({ url: authCodeUrl });
});

router.get("/callback", async (req, res, next) => {
  try {
    const code = String(req.query.code || "");
    const msal = getMsal();
    const tokenResp = await msal.acquireTokenByCode({
      scopes,
      redirectUri: process.env.MS_REDIRECT_URI!,
      code,
    });

    // Fetch profile email to tie account
    const client = Client.init({
      authProvider: (done) => done(null, tokenResp.accessToken!),
    });
    const me = await client.api("/me").get();

    const email = me.mail || me.userPrincipalName;
    if (!email) throw new Error("No email from Graph");

    const user = await prisma.user.upsert({
      where: { email },
      update: { name: me.displayName || undefined },
      create: { email, name: me.displayName || undefined }
    });

    await prisma.account.upsert({
      where: { emailAddress: email },
      update: {
        userId: user.id,
        type: "outlook",
        provider: "microsoft",
        accessTokenEnc: tokenResp.accessToken ? encrypt(tokenResp.accessToken) : undefined,
        refreshTokenEnc: tokenResp.refreshToken ? encrypt(tokenResp.refreshToken) : undefined,
        expiresAt: tokenResp.expiresOn ? tokenResp.expiresOn : undefined,
        scope: scopes.join(" "),
      },
      create: {
        userId: user.id,
        type: "outlook",
        provider: "microsoft",
        emailAddress: email,
        accessTokenEnc: tokenResp.accessToken ? encrypt(tokenResp.accessToken) : undefined,
        refreshTokenEnc: tokenResp.refreshToken ? encrypt(tokenResp.refreshToken) : undefined,
        expiresAt: tokenResp.expiresOn ? tokenResp.expiresOn : undefined,
        scope: scopes.join(" "),
      }
    });

    const token = jwt.sign({ uid: user.id, email: user.email }, process.env.JWT_SECRET || "secret", { expiresIn: "7d" });
    res.redirect(`${process.env.WEB_ORIGIN || "http://localhost:5173"}/oauth/success#token=${token}`);
  } catch (e) {
    next(e);
  }
});

export const outlookAuthRouter = router;
