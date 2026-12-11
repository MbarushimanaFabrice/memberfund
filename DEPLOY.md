# MemberFund: deploying to a server

How to run MemberFund on a Linux server (VPS) with Docker, HTTPS on your domain, Gmail for
email, daily backups, and automatic updates from GitHub. Daily Docker use on your own computer
is in [DOCKER.md](DOCKER.md).

## How it fits together

```
 Internet ──HTTPS──► server's nginx (port 443, certbot certificate)    deploy/nginx-memberfund.conf
                         │  sets X-Forwarded-For = visitor's address
                         ▼
                  127.0.0.1:18080  edge (nginx container)               infra/edge/default.prod.conf
                         │ /api, /files            │ everything else
                         ▼                         ▼
                        api ── worker             web (website)
                         │       │
          postgres ◄─────┴───────┤──► redis-cache (cache, rate limits)
                                 └──► redis-queue (jobs) ──► Gmail SMTP
          backup: daily pg_dump into the `backups` volume
```

Only the edge is published, and only on `127.0.0.1`, so nothing in Docker can be reached from
the internet except through the server's nginx. The database and Redis have no ports at all.

## What you need

- A Linux server with 2 GB RAM or more (the containers are limited to about 3 GB in total, but
  rarely use that), 20 GB disk, Ubuntu 22.04+ or similar.
- A domain or subdomain whose DNS **A record** points to the server's IP address.
- A Gmail account with 2-Step Verification, for sending email.
- The project in a GitHub repository (for automatic updates).

## 1. Prepare the server (once)

```bash
# Docker Engine and the Compose plugin (v2.24 or newer)
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER          # log out and in again afterwards
docker compose version

# nginx and certbot for HTTPS, git for updates
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx git

# Firewall: SSH and web only
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

## 2. Get the code onto the server

```bash
sudo mkdir -p /var/www/memberfund && sudo chown $USER: /var/www/memberfund
git clone https://github.com/<you>/<repo>.git /var/www/memberfund
cd /var/www/memberfund
```
For a private repository, add a read-only **deploy key** to GitHub (repo Settings > Deploy keys)
and clone with the `git@github.com:` address.

## 3. Create the production `.env`

```bash
docker run --rm -v "$PWD:/w" -w /w -u "$(id -u)" node:24-alpine node scripts/init-env.mjs --production
nano .env
```
`init-env.mjs` fills every password and secret with a random value and prints the first admin's
password once: **write it down**. Then edit by hand:

| Setting | Value |
|---|---|
| `APP_URL`, `PUBLIC_API_URL`, `CORS_ORIGINS` | `https://your-domain` (all three the same) |
| `SMTP_USER`, `MAIL_FROM` | your Gmail address |
| `SMTP_PASSWORD` | a Gmail **App Password**: https://myaccount.google.com/apppasswords (16 letters, no spaces) |
| `PLATFORM_ADMIN_EMAIL` | your own address |
| `GOOGLE_CLIENT_ID` | optional, for "Sign in with Google" |
| `EDGE_PORT` | keep `18080` unless `ss -tlnp` shows it is taken |

Keep `.env` private (`chmod 600 .env`). It is never committed to git. Back it up somewhere safe:
without `POSTGRES_PASSWORD` and `JWT_ACCESS_SECRET` a restore is much harder.

## 4. Start it

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps -a
```
The first build takes a few minutes. `migrate` showing `Exited (0)` is correct. Check the API:
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml exec api wget -qO- http://127.0.0.1:4000/health/ready
```

Tip: save typing with an alias (add it to `~/.bashrc`):
```bash
alias dcp='docker compose -f docker-compose.yml -f docker-compose.prod.yml'
```
The rest of this guide uses `dcp`.

## 5. HTTPS with the server's nginx

```bash
sed -i 's/memberfund.example.com/your-domain/' deploy/nginx-memberfund.conf
sudo cp deploy/nginx-memberfund.conf /etc/nginx/sites-available/memberfund
sudo ln -s /etc/nginx/sites-available/memberfund /etc/nginx/sites-enabled/memberfund
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d your-domain
```
certbot adds the certificate and the http → https redirect, and renews it automatically.
If you changed `EDGE_PORT`, change `18080` in that file too. Other sites on the server are not
touched.

## 6. Check it

```bash
docker run --rm --network host -v "$PWD:/w" -w /w node:24-alpine node scripts/smoke.mjs https://your-domain --login
dcp exec worker node dist/scripts/check-mail.js you@example.com
```
The first checks the website, the API, the database, Redis, uploaded files, HTTPS and signing
in. The second checks Gmail and sends you a test email. Then open `https://your-domain`, sign in
as `PLATFORM_ADMIN_EMAIL` and **change the password**.

## 7. Automatic updates from GitHub

`.github/workflows/deploy.yml` runs on every push to `main` (and by hand from the Actions tab).
It connects to the server over SSH, runs `git pull`, rebuilds what changed, restarts it, and
waits until the API reports healthy. Database changes are applied by `migrate` on each start.

Set it up once:
1. On your computer, make a key only for this: `ssh-keygen -t ed25519 -f memberfund_deploy -N ""`
2. On the server, append `memberfund_deploy.pub` to `~/.ssh/authorized_keys` of the user that runs
   docker.
3. In GitHub, repo **Settings > Secrets and variables > Actions**, add:

   | Secret | Value |
   |---|---|
   | `VPS_HOST` | server address |
   | `VPS_USER` | that user |
   | `VPS_SSH_KEY` | the whole content of `memberfund_deploy` (the private key) |
   | `VPS_APP_DIR` | `/var/www/memberfund` |
   | `VPS_KNOWN_HOSTS` | recommended: output of `ssh-keyscan -H <server>` run from a network you trust |

4. Delete `memberfund_deploy` from your computer, or keep it somewhere safe. Never commit it.

`.github/workflows/docker-ci.yml` also builds both images on every push, so a broken build is
seen before it reaches the server.

## Everyday operation

```bash
dcp ps -a                              # status
dcp logs -f --tail 100 api worker      # logs
dcp restart api worker                 # restart the app
dcp up -d                              # after editing .env (restart does not re-read it)
dcp up -d --build                      # by hand, what the deploy workflow does
docker stats --no-stream               # memory and CPU against the limits
```

### Backups

`backup` dumps the database every night into the `backups` volume and keeps
`BACKUP_KEEP_DAYS` (14) days.
```bash
dcp run --rm backup sh /backup.sh --once           # back up now
dcp exec backup ls -lh /backups                    # list
docker cp memberfund-backup-1:/backups ./backups   # copy out of Docker
```
**Copy backups off the server** regularly (for example `scp` or `rsync` from another machine):
a backup on the same disk does not survive losing the server. Uploaded pictures and export
files are in the `memberfund_storage` volume; back that up too. Restoring: DOCKER.md §14, with
`dcp` instead of `docker compose`.

### Updating by hand (without GitHub Actions)

```bash
cd /var/www/memberfund && git pull && dcp up -d --build && docker image prune -f
```

## Production checklist

- [ ] DNS points to the server; `https://your-domain` shows a padlock
- [ ] `.env` from `.env.production.example`: no `CHANGE_ME`, no `example.com` left
      (`grep -nE 'CHANGE_ME|example\.com|youraddress' .env` prints nothing)
- [ ] `COOKIE_SECURE=true`; `APP_URL`, `PUBLIC_API_URL`, `CORS_ORIGINS` are the https domain
- [ ] Gmail App Password works (`check-mail.js` says OK twice)
- [ ] Platform admin password changed after the first sign-in
- [ ] Smoke test passes
- [ ] Backups copied off the server, and a restore tried once
- [ ] `docker-compose.override.yml` is never used on the server (always `dcp`, never plain
      `docker compose`): it would open the database and Redis ports

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| `502 Bad Gateway` from the server's nginx | The stack is down or `EDGE_PORT` differs from the nginx file. `dcp ps -a`, `curl -I http://127.0.0.1:18080` |
| `!override` / `!reset` errors | Docker Compose is too old. Needs v2.24+: `docker compose version` |
| `api` restarting | `dcp logs --tail 50 api`: usually a missing or invalid `.env` value |
| Signed out right after signing in | `COOKIE_SECURE=true` but the site is opened over plain http. Use https |
| Emails not arriving | `dcp logs worker`; run `check-mail.js`. `535` means a wrong App Password. Gmail allows about 500 a day |
| Every visitor has the same IP in the activity log | The server's nginx must set `X-Forwarded-For $remote_addr` (it does in `deploy/nginx-memberfund.conf`) |
| Deploy workflow: `Host key verification failed` | Set `VPS_KNOWN_HOSTS`, or the server key changed |
| Deploy workflow: `git pull` refuses | Someone edited files on the server. `git status` there, then `git stash` or discard |
| Out of memory | `docker stats --no-stream`; raise `mem_limit` in `docker-compose.prod.yml` or use a larger server |
