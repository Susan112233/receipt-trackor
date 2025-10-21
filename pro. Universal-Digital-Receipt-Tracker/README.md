# Universal Digital Receipt Tracker (UDRT)

A full‑stack web app to automatically scan your email for receipts/invoices, extract structured data with an AI-assisted parser, and visualize spending by time and category.

**Tech stack**
- **Backend**: Node 20, TypeScript, Express, Prisma (PostgreSQL), BullMQ (Redis), Google Gmail API, Microsoft Graph (Outlook), IMAP (for iCloud/other providers), pdf-parse, mailparser, optional OpenAI extractor.
- **Frontend**: React 18 (Vite), TypeScript, Tailwind CSS, Framer Motion, Chart.js, Zustand, `@react-three/fiber` + `three` for 3D.
- **Infra**: Docker Compose (Postgres + Redis + API + Web).

> ⚠️ **Email & Privacy**  
> This project requests *read access* to email content to detect receipts. Only use on accounts you control. For Gmail/Google Workspace you must undergo app verification to remove the "unverified app" screen in production. For Apple iCloud Mail, IMAP with app-specific passwords is required. Tokens are encrypted at rest.

## Features
- Connect **Gmail**, **Outlook**, or **IMAP**.
- Scheduled mailbox scans (daily/weekly/monthly/quarterly/yearly).
- Finds likely receipts by keywords and heuristics.
- Extracts **merchant**, **date**, **total**, **currency**, **line items** (best-effort), **tax/tip**, and **category**.
- Aggregations by **time range** and **category**; charts and animated, premium UI with 3D background.
- Optional **LLM-enhanced extraction** (set `OPENAI_API_KEY`). Falls back to a fast heuristic parser.

## Quick Start (Docker)
```bash
# 1) Clone and enter
# git clone <your fork> && cd universal-digital-receipt-tracker

# 2) Copy env templates
cp api/.env.example api/.env
cp web/.env.example web/.env

# 3) Edit api/.env with your secrets (ENCRYPTION_KEY, DB URL, Redis, OAuth keys)
#    Edit web/.env VITE_API_URL if needed

# 4) Start
docker compose up --build

# API at http://localhost:4000, Web at http://localhost:5173
```

## Manual Dev
- **API**: in `api/` run `npm i` then `npm run dev` (requires Postgres + Redis).
- **Web**: in `web/` run `npm i` then `npm run dev`.

## OAuth Setup
### Google (Gmail)
1. Create OAuth Client at Google Cloud Console. Authorized redirect URI: `http://localhost:4000/auth/google/callback`
2. Scopes used: `https://www.googleapis.com/auth/gmail.readonly openid email profile` (optionally `gmail.modify` for labeling).
3. Put creds in `api/.env`.

### Microsoft (Outlook)
1. Register an app in Azure portal (MSAL). Redirect URI: `http://localhost:4000/auth/outlook/callback`
2. API permissions: Microsoft Graph **Mail.Read** (delegated), plus `offline_access`, `openid`, `email`.
3. Put creds in `api/.env`.

### IMAP (for iCloud/others)
- Supply IMAP host, username (email), and an app-specific password in the **Connect Accounts** screen.

## Database Schema (Prisma)
- Users, Accounts (connected mailboxes), Receipts (parsed), ScanJob (user schedule).

## Security Notes
- OAuth tokens and IMAP passwords are **AES-256-GCM encrypted** using `ENCRYPTION_KEY` before storing.
- CORS is locked to your web origin (configure `WEB_ORIGIN` in `.env`).
- This is a student project; perform your own security review before production.

## Optional: AI Extractor (OpenAI)
- Set `OPENAI_API_KEY` in `api/.env`. The parser will combine heuristics + LLM.
- No key? The heuristic parser still works.

## Seeding Demo Data
```bash
cd api
npm run prisma:deploy
npm run seed
```
Then open the web app and choose **Demo Mode** to explore charts without connecting email.

---

## Scripts
- `docker compose up --build` – Full stack
- API (in `/api`):
  - `npm run dev` – dev server (ts-node-dev)
  - `npm run build && npm start` – production
  - `npm run prisma:deploy` – migrate schema
  - `npm run seed` – insert demo user + receipts
- Web (in `/web`):
  - `npm run dev` – Vite dev server
  - `npm run build && npm run preview` – production preview

## License
MIT
