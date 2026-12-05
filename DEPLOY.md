# Deploying to an Ubuntu server with Docker

You'll end up with two containers on one server:

- **app**: the blog (Next.js). Your SQLite database lives in `./data/`, uploaded and Notion images in `./storage/`.
- **caddy**: the web server in front. It gets and renews the HTTPS certificate for your domain automatically.

Only Caddy is reachable from the internet (ports 80/443). Database migrations run automatically every time the app starts.

---

## 0. What you need

- An Ubuntu server, 22.04 or 24.04, with **at least 2 GB RAM**. With 1 GB, add swap (see Troubleshooting); the build needs the memory.
- A domain, e.g. `7r00t.dev`, with **DNS A records** for `@` and `www` pointing at the server's IP.
- SSH access to the server as a user with `sudo`.

Every command below runs **on the server** unless it says *on your PC*.

## 1. Install Docker

```bash
sudo apt update && sudo apt install -y ca-certificates curl git sqlite3
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update && sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER     # then log out and back in
docker compose version            # should print a version
```

## 2. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw enable
```

> Docker publishes ports by editing iptables directly, so ufw can't block a port Docker publishes. That's why the app container doesn't publish port 3000 at all: only Caddy's 80/443 are open.

## 3. Get the code (private repo)

The repo is private, so give the server a **read-only deploy key**:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/blog0_deploy -N "" -C "blog0 deploy"
cat ~/.ssh/blog0_deploy.pub
```

Copy the printed key. On GitHub, open **7r00t/blog0 → Settings → Deploy keys → Add deploy key**, paste it, and leave **"Allow write access" unticked**. Then:

```bash
cat >> ~/.ssh/config <<'EOF'
Host github-blog0
  HostName github.com
  User git
  IdentityFile ~/.ssh/blog0_deploy
  IdentitiesOnly yes
EOF

sudo mkdir -p /opt/blog0 && sudo chown $USER:$USER /opt/blog0
git clone git@github-blog0:7r00t/blog0.git /opt/blog0
cd /opt/blog0
```

## 4. Configure

```bash
cp .env.production.example .env
openssl rand -base64 48          # copy this into AUTH_SECRET
nano .env                        # fill in DOMAIN, NEXT_PUBLIC_SITE_URL, AUTH_* and any integrations
chmod 600 .env
```

The minimum is `DOMAIN`, `NEXT_PUBLIC_SITE_URL`, `AUTH_SECRET`, `AUTH_URL` and `NEXTAUTH_URL`. Everything else is optional; see [Integrations](#9-integrations) below.

Create the data folders. The app runs as user id 1000 inside the container:

```bash
mkdir -p data storage backups
sudo chown -R 1000:1000 data storage
```

## 5. Bring your existing posts (recommended)

This copies your current database (posts, settings, admin account) and images from your PC.

*On your PC*, in PowerShell from the project folder. **Stop `npm run dev` first** so the database file is consistent:

```powershell
scp prisma\dev.db YOUR_USER@YOUR_SERVER:/opt/blog0/data/blog.db
scp -r storage\media YOUR_USER@YOUR_SERVER:/opt/blog0/storage/
```

Then, on the server, fix ownership again:

```bash
sudo chown -R 1000:1000 /opt/blog0/data /opt/blog0/storage
```

*Starting fresh instead?* Skip this step. The database is created empty on first start, and you make an admin in step 7.

## 6. Start it

There are two ways to get the image. Pick one.

### Option A: build on the server (simplest)

```bash
cd /opt/blog0
docker compose up -d --build     # the first build takes a few minutes
docker compose logs -f app       # wait for "Ready" and "[scheduler] started", then Ctrl+C
docker compose ps                # both should show "healthy" / "running"
```

### Option B: use the image GitHub builds for you (no build on the server)

Every push to `main` makes GitHub Actions build the image, **start and test it**, and publish it privately as `ghcr.io/7r00t/blog0:latest`. That saves your server the build time and memory.

1. *Once, on your PC:* tell GitHub your site URL, which gets built into the image:
   ```powershell
   gh variable set SITE_URL --body "https://YOUR_DOMAIN"
   ```
   Then push any commit, or rerun the latest **Docker image** run in the repo's **Actions** tab.
2. *Once, on the server:* log in to the registry. Create a **classic** token at GitHub → Settings → Developer settings → Personal access tokens, with only the `read:packages` scope:
   ```bash
   echo YOUR_TOKEN | docker login ghcr.io -u 7r00t --password-stdin
   echo 'BLOG_IMAGE=ghcr.io/7r00t/blog0:latest' >> .env
   ```
3. Start it:
   ```bash
   docker compose pull app
   docker compose up -d --no-build
   ```

You don't need to `git clone` the source on the server for option B, but you still need `docker-compose.yml`, `docker/Caddyfile` and `scripts/backup.sh`, so cloning is the easy way to get them.

---

Open `https://YOUR_DOMAIN`. Caddy fetches the certificate on the first request, which takes a few seconds.

## 7. Secure the admin account

**Do this right away.** It creates the admin, or resets the password if the account already exists; you'll be prompted for the new password:

```bash
docker compose exec app node scripts/create-admin.mjs you@example.com
```

Then log in at `https://YOUR_DOMAIN/admin`. If you copied your database in step 5, use your existing admin email and choose a new, strong password; the old default must not stay in use.

## 8. Backups

The script makes a consistent copy of the database while the site is running, plus a copy of `storage/` and your `.env`:

```bash
./scripts/backup.sh                       # creates backups/<date>/
crontab -e                                # add the daily line below
```

```cron
30 3 * * * cd /opt/blog0 && ./scripts/backup.sh >> backups/backup.log 2>&1
```

Backups on the same server don't survive the server dying. Pull them to your PC now and then:

```powershell
scp -r YOUR_USER@YOUR_SERVER:/opt/blog0/backups .\server-backups
```

**Restore:** `docker compose stop app`, copy a backup's `blog.db` to `data/blog.db`, unpack `storage.tar.gz` into the project folder, run `sudo chown -R 1000:1000 data storage`, then `docker compose start app`.

## 9. Integrations

All of these go in `.env`. After changing it, run `docker compose up -d` to restart with the new values.

| What | Settings | Notes |
|---|---|---|
| **Notion sync** | `NOTION_API_KEY`, `NOTION_DATABASE_ID` | Runs every 30 min. Check it in **Admin → Automation**. |
| **HTB auto-unlock** | `HTB_API_TOKEN` | app.hackthebox.com → Profile Settings → App Tokens. Checks every 6 h. |
| **M-Pesa (real money)** | `MPESA_*` live keys + `MPESA_ENV="production"` | Safaricom calls back `https://YOUR_DOMAIN/api/mpesa/callback`, so HTTPS must work first. Check the status in **Admin → Support Box**. |
| **Email notifications** | *none: set it up in **Admin → Email*** | Use the **Send test email** button. Many VPS providers block outgoing port 25; use 587 (STARTTLS) or 465 (SSL). The SMTP password is encrypted with `AUTH_SECRET`; if you change that secret, re-enter the password. |
| **Site URL change** | `NEXT_PUBLIC_SITE_URL` | It's built into the app, so rebuild: `docker compose up -d --build`. |

## 10. Updating to a new version

### Automatic (set up)

Every push to `main` runs the **Docker image** workflow. If the image builds and passes its smoke test, the `deploy` job logs into the server over SSH and runs:

```bash
cd /opt/blog0 && git fetch origin main && git merge --ff-only <commit> && ./scripts/deploy.sh
```

`scripts/deploy.sh` takes a backup, rebuilds and restarts with `docker compose up -d --build` (the server is ARM, so it builds its own image instead of pulling the x86 one from GHCR), waits for the app to report healthy, and prints the last logs if it doesn't. Follow a deploy in the repo's **Actions** tab.

It uses these repository secrets (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `DEPLOY_HOST` | the server's IP |
| `DEPLOY_USER` | `ubuntu` |
| `DEPLOY_SSH_KEY` | private half of a key used only for deploys; its public half is in the server's `~/.ssh/authorized_keys` |
| `DEPLOY_KNOWN_HOSTS` | the server's SSH host key line, so Actions refuses to talk to any other machine |

To stop automatic deploys, delete the `deploy` job or the `DEPLOY_SSH_KEY` secret. To revoke the key, remove its line (comment `blog0 github-actions deploy`) from the server's `~/.ssh/authorized_keys`.

### By hand

On your PC, commit and `git push`. Then on the server:

```bash
cd /opt/blog0
./scripts/backup.sh               # safety first
git pull

# Option A (build on server):
docker compose up -d --build
# Option B (prebuilt image): wait for the GitHub "Docker image" run to go green, then
docker compose pull app && docker compose up -d --no-build

docker image prune -f             # clean up old images
```

Migrations apply automatically when the new container starts. **Rolling back** with option B: every build is also tagged by commit, so set `BLOG_IMAGE=ghcr.io/7r00t/blog0:sha-abc1234` in `.env` and run `docker compose up -d --no-build`.

## 11. Building the Docker image yourself

Useful for testing the image on your PC (with Docker Desktop) before deploying, or for building without compose.

```bash
# Build. NEXT_PUBLIC_SITE_URL is baked into the image.
docker build -t blog0:latest --build-arg NEXT_PUBLIC_SITE_URL=https://YOUR_DOMAIN .

# Run it on http://localhost:3000 with throwaway data folders
mkdir -p data storage
docker run --rm -p 3000:3000 \
  -e AUTH_SECRET="$(openssl rand -base64 48)" \
  -e ENABLE_SCHEDULER=false \
  -v "$PWD/data:/app/data" -v "$PWD/storage:/app/storage" \
  blog0:latest

# In another terminal: health check, and create an admin
curl http://localhost:3000/api/health
docker ps                                   # find the container name
docker exec -it CONTAINER node scripts/create-admin.mjs you@example.com
```

On Windows PowerShell, use `${PWD}` instead of `$PWD`, and generate the secret with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.

**What the build does** (`Dockerfile`, three stages):
1. **deps:** `npm ci`, which also generates the Prisma client for Linux.
2. **builder:** `next build` in standalone mode, a self-contained server of about 170 MB.
3. **runner:** copies only the server, static files, Prisma (client, CLI, migrations) and `scripts/create-admin.mjs`, and runs as the unprivileged `node` user. On start, `docker/entrypoint.sh` checks the data folders are writable, runs `prisma migrate deploy`, then starts `node server.js`.

Image tags: `blog0:latest` locally; `ghcr.io/7r00t/blog0:latest` and `:sha-<commit>` from GitHub Actions.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `ERROR: /app/data is not writable` | `sudo chown -R 1000:1000 data storage`, then `docker compose up -d` |
| Build is killed / "JavaScript heap out of memory" | Add swap: `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' \| sudo tee -a /etc/fstab` |
| HTTPS fails / certificate errors | The DNS A record must point at this server, and ports 80 and 443 must be open. Check with `docker compose logs caddy`. |
| 502 Bad Gateway | The app isn't healthy yet or crashed: `docker compose logs app` |
| Locked out after too many login attempts | Wait 15 minutes, or reset the password with `create-admin.mjs` (step 7) |
| You already run nginx | Remove the `caddy` service from `docker-compose.yml`, change `expose: ["3000"]` to `ports: ["127.0.0.1:3000:3000"]`, and proxy to it. nginx must **overwrite** `X-Forwarded-For`: `proxy_set_header X-Forwarded-For $remote_addr;` |

## Everyday commands

| Command | What it does |
|---|---|
| `docker compose ps` | Status of both containers |
| `docker compose logs -f app` | Live app logs |
| `docker compose restart app` | Restart the blog |
| `docker compose down` | Stop everything (data in `data/` and `storage/` is kept) |
| `docker compose exec app node scripts/create-admin.mjs EMAIL` | Create an admin / reset a password |
| `./scripts/backup.sh` | Back up now |
