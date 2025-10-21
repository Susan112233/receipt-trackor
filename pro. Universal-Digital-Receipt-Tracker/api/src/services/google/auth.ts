import { Router } from "express";
import { google } from "googleapis";
import { prisma } from "../../db.js";
import { encrypt } from "../../utils/crypto.js";
import jwt from "jsonwebtoken";

const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly", "openid", "email", "profile"];
const router = Router();

function getClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) throw new Error("Google OAuth env missing");
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);
}

router.get("/", async (req, res) => {
  const oAuth2 = getClient();
  const url = oAuth2.generateAuthUrl({ access_type: "offline", scope: SCOPES, prompt: "consent" });
  res.json({ url });
});

router.get("/callback", async (req, res, next) => {
  try {
    const code = String(req.query.code || "");
    const oAuth2 = getClient();
    const { tokens } = await oAuth2.getToken(code);
    oAuth2.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: oAuth2 });
    const { data: me } = await oauth2.userinfo.get();
    if (!me.email) throw new Error("No email from Google");

    // Upsert user & account
    const user = await prisma.user.upsert({
      where: { email: me.email },
      update: { name: me.name || undefined, avatarUrl: me.picture || undefined },
      create: { email: me.email, name: me.name || undefined, },
    });

    const account = await prisma.account.upsert({
      where: { emailAddress: me.email },
      update: {
        userId: user.id,
        type: "gmail",
        provider: "google",
        accessTokenEnc: tokens.access_token ? encrypt(tokens.access_token) : undefined,
        refreshTokenEnc: tokens.refresh_token ? encrypt(tokens.refresh_token) : undefined,
        expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
        scope: tokens.scope,
      },
      create: {
        userId: user.id,
        type: "gmail",
        provider: "google",
        emailAddress: me.email,
        accessTokenEnc: tokens.access_token ? encrypt(tokens.access_token) : undefined,
        refreshTokenEnc: tokens.refresh_token ? encrypt(tokens.refresh_token) : undefined,
        expiresAt: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
        scope: tokens.scope,
      }
    });

    // Issue a simple JWT for the SPA
    const token = jwt.sign({ uid: user.id, email: user.email }, process.env.JWT_SECRET || "secret", { expiresIn: "7d" });
    res.redirect(`${process.env.WEB_ORIGIN || "http://localhost:5173"}/oauth/success#token=${token}`);
  } catch (e) {
    next(e);
  }
});

export const googleAuthRouter = router;
