# MemberFund

Savings and loan management for cooperatives (SACCOs). Each cooperative gets its own
workspace where members, savings, loans, shares and dividends are recorded, and every
member can follow their own account.

Live: **https://memberfund.iduka.store**

## What it does

| Portal | Who uses it | Main pages |
|---|---|---|
| Platform | You, the platform owner | Approve cooperatives, plans, users, contact messages, audit log |
| Admin | Cooperative leaders (chair, treasurer, loan officer) | Members, savings, loans, shares, dividends, reports, roles and permissions, settings |
| Secretary | The person who records money | Record deposits and withdrawals, members, transactions, reports |
| Member | Every member | Balance, savings history, loans and repayment schedule, shares, profile |

Also: email notifications, CSV import and export, PDF and Excel reports, an activity log of
every change, custom roles, and a cooperative's own colour and logo.

## Technology

- **Website:** React 19, TanStack Start, Tailwind CSS 4, Vite
- **API:** Node.js 24, Express 5, TypeScript, Drizzle ORM
- **Data:** PostgreSQL 17 (all records), Redis (cache and rate limits), Redis + BullMQ (background jobs)
- **Running it:** Docker Compose, nginx, GitHub Actions for automatic deploys

```
 Browser ──► edge (nginx) ──► /api, /files ──► api ──► postgres
                   │                            │
                   └──► everything else ──► web └──► redis-cache
                                                     redis-queue ──► worker ──► email
```

## Project structure

```
.
├── frontend/                  the website (src/routes = pages, src/components = UI)
├── backend/                   the API and the background worker
│   ├── src/modules/           one folder per feature (savings, loans, members, ...)
│   ├── src/db/                tables, migrations, seed data
│   └── docs/                  design documents (architecture, API, database)
├── infra/edge/                nginx inside Docker (routes /api to the API)
├── deploy/                    nginx on the server (HTTPS for the domain)
├── scripts/                   init-env.mjs (creates .env), smoke.mjs (health check)
├── .github/workflows/         CI checks and the automatic deploy
├── docker-compose.yml         every service
├── docker-compose.override.yml  development extras (loaded automatically on your computer)
├── docker-compose.prod.yml    production extras (used on the server)
├── DOCKER.md                  full Docker guide for your computer
└── DEPLOY.md                  full server guide
```

---

## Run it on your computer

You need [Docker](https://docs.docker.com/get-docker/) with Compose v2.24 or newer.

```bash
git clone git@github.com:MbarushimanaFabrice/cashroute.git memberfund
cd memberfund

# Create .env (skip if you already have one, or you overwrite your passwords)
cp .env.example .env

# Build and start everything
docker compose up -d --build
docker compose ps -a        # "migrate  Exited (0)" is correct: it set up the database and stopped
```

Open:

| Address | What |
|---|---|
| http://localhost:5173 | The website |
| http://localhost:4000/api/docs | API documentation |
| http://localhost:8025 | Mailpit: every email the app sends lands here, nothing is really sent |

On your computer the database is filled with a demo cooperative. Sign in with the password
`DEMO_PASSWORD` from your `.env`:

| Email | Role |
|---|---|
| `platform@memberfund.local` | Platform admin (password: `PLATFORM_ADMIN_PASSWORD`) |
| `jean-bosco@coop.rw` | Cooperative admin |
| `eric@coop.rw` | Secretary |
| `aline@coop.rw` | Member |

Daily commands:

```bash
docker compose logs -f --tail 100 api worker web   # watch logs
docker compose restart api worker                  # restart the backend
docker compose up -d                               # after changing .env
docker compose up -d --build                       # after changing packages or a Dockerfile
docker compose down                                # stop (your data is kept)
```

Code changes in `frontend/src` and `backend/src` reload by themselves. More in
[DOCKER.md](DOCKER.md): database, Redis, jobs, backups, troubleshooting.

### Checks before you push

```bash
cd backend  && npm ci && npm run lint && npm run typecheck && npm test
cd frontend && npm ci && npm run lint && npx tsc --noEmit
```

GitHub runs the backend checks and builds both Docker images on every push
(`.github/workflows/backend-ci.yml`, `docker-ci.yml`).

---

## Deploy to the server

The site runs on a Linux server (VPS) with Docker. The server's own nginx serves HTTPS for
`memberfund.iduka.store` and forwards to the app on `127.0.0.1:18080`. The database and Redis
are never reachable from the internet. After the first setup, every push to `main` updates the
server by itself.

Server folder used below: `/var/www/memberfund`. Full details: [DEPLOY.md](DEPLOY.md).

### 1. DNS

At the DNS provider of `iduka.store`, add:

| Type | Name | Value |
|---|---|---|
| A | `memberfund` | the server's IP address |

Check it: `ping memberfund.iduka.store` shows that IP.

### 2. Prepare the server (once)

Ubuntu 22.04 or newer, 2 GB RAM, 20 GB disk.

```bash
# Docker and the Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER          # then log out and back in
docker compose version                 # must be v2.24 or newer

# nginx and certbot for HTTPS, git for updates
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx git

# Firewall: SSH and web only
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

### 3. Get the code onto the server

The repository is private, so the server needs read access: a **deploy key**
(GitHub > repository Settings > Deploy keys) or an SSH key of your account.

```bash
sudo mkdir -p /var/www/memberfund && sudo chown $USER: /var/www/memberfund
git clone git@github.com:MbarushimanaFabrice/cashroute.git /var/www/memberfund
cd /var/www/memberfund
```

### 4. Create the production `.env`

```bash
docker run --rm -v "$PWD:/w" -w /w -u "$(id -u)" node:24-alpine node scripts/init-env.mjs --production
chmod 600 .env
nano .env
```

`init-env.mjs` fills every password and secret with a random value and prints the first
platform admin password **once: write it down**. It refuses to run if `.env` already exists, so
your passwords are never overwritten. Then check or set:

| Setting | Value |
|---|---|
| `APP_URL`, `PUBLIC_API_URL`, `CORS_ORIGINS` | `https://memberfund.iduka.store` (all three the same) |
| `COOKIE_SECURE` | `true` |
| `SMTP_USER`, `MAIL_FROM` | your Gmail address |
| `SMTP_PASSWORD` | a Gmail **App Password** (https://myaccount.google.com/apppasswords) |
| `PLATFORM_ADMIN_EMAIL` | your own email address |
| `EDGE_PORT` | `18080`, unless `ss -tlnp` shows it is taken |

Nothing should be left to fill in: `grep -nE 'CHANGE_ME|example\.com' .env` prints nothing.
`.env` is never committed. Keep a copy somewhere safe.

### 5. Start the app

On the server, always use both Compose files. Plain `docker compose` would also load the
development file, which opens the database to the network. Save typing with an alias:

```bash
echo "alias dcp='docker compose -f docker-compose.yml -f docker-compose.prod.yml'" >> ~/.bashrc
source ~/.bashrc

dcp up -d --build        # first build takes a few minutes
dcp ps -a                # migrate "Exited (0)" is correct
dcp exec api wget -qO- http://127.0.0.1:4000/health/ready
```

### 6. HTTPS with the server's nginx

```bash
sudo cp deploy/nginx-memberfund.conf /etc/nginx/sites-available/memberfund
sudo ln -s /etc/nginx/sites-available/memberfund /etc/nginx/sites-enabled/memberfund
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d memberfund.iduka.store
```

certbot adds the certificate and the http to https redirect, and renews it automatically.
Other sites on the server are not touched.

### 7. Check it

```bash
# Website, API, database, Redis, files, HTTPS and signing in
docker run --rm --network host -v "$PWD:/w" -w /w node:24-alpine \
  node scripts/smoke.mjs https://memberfund.iduka.store --login

# Gmail: sends you a test email
dcp exec worker node dist/scripts/check-mail.js you@example.com
```

Open https://memberfund.iduka.store, sign in as `PLATFORM_ADMIN_EMAIL` and **change the password**.

### 8. Automatic deploys from GitHub

`.github/workflows/deploy.yml` runs on every push to `main` (and by hand from the Actions tab).
It connects to the server over SSH, runs `git pull`, rebuilds only what changed, restarts it,
and waits until the API reports healthy. Database changes are applied on each start.

Set it up once:

1. Make a key pair only for GitHub Actions (on your computer):
   ```bash
   ssh-keygen -t ed25519 -f github_actions_vps -N ""
   ```
2. On the server, add the **public** key to the deploying user:
   ```bash
   cat github_actions_vps.pub >> ~/.ssh/authorized_keys
   ```
3. In GitHub, repository **Settings > Secrets and variables > Actions > New repository secret**:

   | Secret | Value |
   |---|---|
   | `VPS_HOST` | the server's IP address or host name |
   | `VPS_USER` | the user on the server that runs Docker |
   | `VPS_SSH_KEY` | the whole **private** key file `github_actions_vps`, including the `BEGIN` and `END` lines |
   | `VPS_APP_DIR` | `/var/www/memberfund` |
   | `VPS_KNOWN_HOSTS` | recommended: output of `ssh-keyscan -H <server>` run from a network you trust |

4. Never commit the private key. Delete it from your computer or keep it somewhere safe.
5. Test it: **Actions > deploy > Run workflow**. A green run means the server is up to date.

From now on: `git push origin main`, wait for the green check in **Actions**, and the live site
has your change.

### Everyday operation on the server

```bash
cd /var/www/memberfund
dcp ps -a                                # status
dcp logs -f --tail 100 api worker        # logs
dcp restart api worker                   # restart the app
dcp up -d                                # after editing .env (restart does not re-read it)
git pull && dcp up -d --build && docker image prune -f   # update by hand, without GitHub Actions
docker stats --no-stream                 # memory and CPU
```

### Backups

The `backup` service dumps the database every night into the `backups` volume and keeps
14 days (`BACKUP_KEEP_DAYS`).

```bash
dcp run --rm backup sh /backup.sh --once           # back up now
dcp exec backup ls -lh /backups                    # list backups
docker cp memberfund-backup-1:/backups ./backups   # copy them out of Docker
```

Copy backups **off the server** regularly: a backup on the same disk does not survive losing
the server. Uploaded pictures and exports are in the `memberfund_storage` volume; back that up
too. Restoring: [DOCKER.md](DOCKER.md) section 14.

### Troubleshooting

| Problem | Fix |
|---|---|
| Deploy workflow fails at SSH | Check the `VPS_*` secrets. `Host key verification failed`: set `VPS_KNOWN_HOSTS` |
| Deploy workflow: `git pull` refuses | Files were edited on the server. Run `git status` there, then `git stash` or discard |
| `502 Bad Gateway` | The app is down or `EDGE_PORT` differs from the nginx file: `dcp ps -a`, `curl -I http://127.0.0.1:18080` |
| `api` keeps restarting | `dcp logs --tail 50 api`: usually a missing or wrong value in `.env` |
| Signed out right after signing in | `COOKIE_SECURE=true` needs https. Open the site with `https://` |
| Emails not arriving | `dcp logs worker`; run `check-mail.js`. `535` means a wrong Gmail App Password |
| `!override` / `!reset` errors | Docker Compose is too old; needs v2.24+ |
| Change not visible after a green deploy | Hard refresh the browser: Ctrl+Shift+R |

### Production checklist

- [ ] `https://memberfund.iduka.store` opens with a padlock
- [ ] `.env` has no `CHANGE_ME` or `example.com` left, and `COOKIE_SECURE=true`
- [ ] Smoke test passes and the Gmail test email arrives
- [ ] Platform admin password changed after the first sign-in
- [ ] `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` and `VPS_APP_DIR` set (plus `VPS_KNOWN_HOSTS` if you can),
      and a manual run of the deploy workflow is green
- [ ] Backups copied off the server, and a restore tried once
