# 7r00t — security blog

Personal site for HackTheBox/CTF writeups and security articles. Next.js 16 (App Router), Prisma + SQLite, NextAuth, MDX.

- **Writeups** (`/writeups`) — machine walkthroughs with target intel, attack path and CVEs. Locked while the machine is active.
- **Blog** (`/blog`) — articles that aren't box walkthroughs.
- **Admin** (`/admin`) — write/upload posts (paste screenshots straight in), Notion sync, featured post, "Currently Hacking", certifications, comment moderation, automation.

## Local development

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env.local  # then fill in the values
npx prisma migrate deploy   # create/upgrade the SQLite database
npm run seed                # first run only: creates the admin from ADMIN_EMAIL/ADMIN_PASSWORD
npm run dev                 # http://localhost:3000
```

`npm run dev:clean` clears the `.next` cache first. Background jobs don't run in dev unless `ENABLE_SCHEDULER=true` — use **Admin → Automation → Run now** instead.

## How locking works

A writeup is shown locked (intro + target intel only, no CVEs or attack path) when its lock switch is on **or** its machine is marked **ACTIVE** — HackTheBox doesn't allow public walkthroughs of active boxes. Readers with the post password can unlock it (signed cookie, guess-limited). When HackTheBox retires a machine, the *HackTheBox retirements* job marks the writeup RETIRED and unlocks it (needs `HTB_API_TOKEN`).

## Deploying

**Ubuntu + Docker: follow [DEPLOY.md](DEPLOY.md)** for step-by-step server setup, HTTPS, backups and updates. The checklist below applies to any host.

### Checklist

1. **Secrets** — set a long random `AUTH_SECRET` (see `.env.example`). Never reuse the example value.
2. **Admin password** — change it in Admin → Identity after the first login.
3. **Site URL** — set `NEXT_PUBLIC_SITE_URL` to the real domain (sitemap, RSS, share images use it).
4. **Persistent disk** — these must survive redeploys:
   - `prisma/dev.db` — the database
   - `storage/media/` — uploaded and Notion-mirrored images

   On Docker, mount both as volumes. Serverless hosts (e.g. Vercel) have no persistent disk; you'd need a hosted database and object storage (S3/R2) instead.
5. **Backups** — copy `prisma/dev.db` and `storage/` off the server on a schedule (Admin → Configuration also has a manual backup).
6. **Reverse proxy** — run behind nginx/Caddy/Cloudflare and make it *overwrite* `X-Forwarded-For` with the real client IP; the login/comment/unlock rate limits use it.
7. **Background jobs** — on a long-running server (`next start`, Docker, VPS) they start automatically. On serverless, set `CRON_SECRET` and call `/api/cron/publish-scheduled` (every few minutes), `/api/cron/notion-sync` and `/api/cron/htb-retirements` from the platform's cron.
8. **HackTheBox token** — set `HTB_API_TOKEN` to enable auto-unlock on retirement.

## Useful commands

| Command | What it does |
|---|---|
| `npm run build` / `npm start` | Production build / server |
| `npx prisma migrate deploy` | Apply database migrations |
| `npx tsc --noEmit` | Type-check |
| `npm run lint` | ESLint |
