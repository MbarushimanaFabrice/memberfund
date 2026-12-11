# MemberFund: Docker guide

Everything you need to run, inspect and fix MemberFund (website and backend) with Docker on
your own computer. Written for a first-time Docker user on **Windows with PowerShell**.
Putting it on a server: see [DEPLOY.md](DEPLOY.md).

> Run every command from the project folder (the one with `docker-compose.yml`):
> ```powershell
> cd D:\digitalcoperative-main
> ```

## Contents
1. [Docker in five words](#1-docker-in-five-words)
2. [The big picture](#2-the-big-picture)
3. [How a request travels](#3-how-a-request-travels)
4. [Project structure](#4-project-structure)
5. [The Docker files explained](#5-the-docker-files-explained)
6. [First-time setup](#6-first-time-setup)
7. [Daily commands](#7-daily-commands)
8. [Logs and debugging](#8-logs-and-debugging)
9. [Checking the database (PostgreSQL)](#9-checking-the-database-postgresql)
10. [Checking Redis](#10-checking-redis)
11. [Background jobs and email](#11-background-jobs-and-email)
12. [Calling the API](#12-calling-the-api)
13. [Changing code, packages, settings and tables](#13-changing-code-packages-settings-and-tables)
14. [Files, backup and restore](#14-files-backup-and-restore)
15. [Production mode](#15-production-mode)
16. [Cleaning up and starting over](#16-cleaning-up-and-starting-over)
17. [Troubleshooting](#17-troubleshooting)
18. [Cheat sheet](#18-cheat-sheet)

---

## 1. Docker in five words

| Word | Meaning | In this project |
|---|---|---|
| **Image** | A packaged program with everything it needs. A template. | `memberfund-api:dev`, `postgres:17-alpine` |
| **Container** | A running copy of an image. Disposable. | `memberfund-api-1` |
| **Volume** | Storage that survives when a container is deleted. | `memberfund_pgdata` (your database) |
| **Network** | A private network where containers reach each other by name. | `memberfund_default` |
| **Compose** | A tool that starts all the containers from one YAML file. | `docker-compose.yml` |

The most important rule: **containers are disposable, volumes hold your data.** Deleting a
container is safe. Deleting a volume erases data for good.

---

## 2. The big picture

```
 YOUR WINDOWS MACHINE
 ┌───────────────────────────────────────────────────────────────────────────┐
 │  Browser                       Postman / API docs    psql tools  Browser  │
 │     │ localhost:5173               │ localhost:4000   │ :5432    │ :8025  │
 │ ────┼──────────────────────────────┼──────────────────┼──────────┼─────── │
 │  DOCKER   network: memberfund_default                 │          │        │
 │     ▼                              │                  ▼          ▼        │
 │ ┌────────┐ /api, /files            ▼           ┌──────────┐ ┌─────────┐   │
 │ │  edge  │ ─────────────────► ┌──────────┐ SQL │ postgres │ │ mailpit │   │
 │ │ nginx  │                    │   api    │ ──► │ all data │ │  inbox  │   │
 │ └────────┘                    │ Express  │     └──────────┘ └─────────┘   │
 │     │ everything else         └──────────┘          ▲            ▲        │
 │     ▼                            │     │            │ SQL        │ SMTP   │
 │ ┌────────┐       cache, limits   │     │ add job ┌──────────┐    │        │
 │ │  web   │      ┌─────────────┐ ◄┘     └───────► │  worker  │ ───┘        │
 │ │website │      │ redis-cache │   ┌─────────────┐│  BullMQ  │             │
 │ └────────┘      └─────────────┘   │ redis-queue │└──────────┘             │
 │                                   └─────────────┘  jobs waiting           │
 │                                                                           │
 │   migrate: runs once at startup (creates tables, loads data), then exits  │
 └───────────────────────────────────────────────────────────────────────────┘
```

### The services

| Service | What it does | Port on your machine | Address inside Docker | Data kept in |
|---|---|---|---|---|
| `edge` | The front door (nginx). Sends `/api` and `/files` to `api`, the rest to `web`, and passes on the visitor's real IP | 5173 | `edge:80` | nothing |
| `web` | The website (frontend) | none (through `edge`) | `web:5173` | nothing |
| `api` | The REST API (Node + Express) | 4000 (development only) | `api:4000` | `storage` volume (files) |
| `worker` | Background jobs: email, exports, imports, dividends, schedules | none | none | `storage` volume |
| `migrate` | Applies database changes and seeds, then **exits** | none | none | none |
| `postgres` | The database. The only source of truth | 5432 | `postgres:5432` | `pgdata` volume |
| `redis-cache` | Temporary speed-up data | 6379 | `redis-cache:6379` | nothing (memory only) |
| `redis-queue` | The list of jobs waiting for the worker | **6380** | `redis-queue:6379` | `redisqueue` volume |
| `mailpit` | Catches all outgoing email so nothing is really sent | 8025 (web), 1025 (SMTP) | `mailpit:1025` | not kept |
| `backup` | Daily database dump (production only, see DEPLOY.md) | none | none | `backups` volume |

`migrate` showing **`Exited (0)`** is correct. `0` means it finished successfully.

### `localhost` versus service names

This confuses everyone at first:

- **From your machine** (browser, database tool) use `localhost` and the port in the table.
- **From one container to another** use the service name: `postgres`, `redis-cache`,
  `redis-queue`, `mailpit`. Inside a container, `localhost` means *that container only*.

That is why the connection addresses `docker-compose.yml` builds use `@postgres:5432`, not `@localhost:5432`.

---

## 3. How a request travels

**Reading data** (for example `GET /api/v1/coop/savings/summary`):

1. The website calls `localhost:5173/api/...`. Docker forwards it to `edge`, which passes it to `api`.
2. `api` applies rate limits (counted in `redis-cache`).
3. It checks your access token, and that your session is still valid in `postgres`.
4. It loads your permissions (cached in `redis-cache`).
5. It looks for the answer in `redis-cache`. If it isn't there, it queries `postgres` and
   stores the result for next time.
6. It returns JSON: `{ "data": ... }`.

**Changing data** (for example recording a deposit):

1. Same checks as above.
2. `api` writes to `postgres` inside one transaction: the ledger entry, the new balance and an
   audit log row. Either all are saved or none.
3. After saving, it bumps a version number in `redis-cache`, so old cached answers are ignored.
4. Slow work (such as an email) is added as a job to `redis-queue`.
5. `api` replies immediately.
6. `worker` picks up the job, does it, and for email sends it to `mailpit`.

**If `redis-cache` stops**, the API still reads and writes through `postgres`, only slower.
**If `redis-queue` stops**, features that need a background job (exports, dividends) fail.
**If `postgres` stops**, nothing works.

---

## 4. Project structure

```
digitalcoperative-main/
├── DOCKER.md                    ← this guide
├── DEPLOY.md                    putting it on a server
├── docker-compose.yml           all services (base, production-like)
├── docker-compose.override.yml  development extras (added automatically)
├── docker-compose.prod.yml      production extras (named with -f on the server)
├── .env                         your settings and passwords (never share or commit)
├── .env.example                 template for .env (development)
├── .env.production.example      template for .env on the server
├── infra/edge/                  nginx settings of the edge container
├── deploy/                      nginx settings for the server itself (HTTPS)
├── scripts/
│   ├── init-env.mjs             creates .env with random passwords
│   └── smoke.mjs                quick check of a running system
├── frontend/                    the website
│   ├── Dockerfile               how the web image is built
│   └── src/                     website code
└── backend/
    ├── Dockerfile               how the API/worker image is built
    ├── .dockerignore            files not copied into the image
    ├── package.json             npm packages and commands
    ├── docs/                    design documents
    ├── scripts/backup.sh        daily database dump
    ├── src/
    │   ├── server.ts                starts the API          (api container)
    │   ├── worker.ts                starts the job worker   (worker container)
    │   ├── app.ts                   builds the Express app
    │   ├── routes.ts                connects every module under /api/v1
    │   ├── config/                  reads and validates .env
    │   ├── db/
    │   │   ├── schema/              table definitions
    │   │   ├── migrations/          SQL changes, applied in order
    │   │   ├── seed/                base data and demo data
    │   │   └── client.ts            PostgreSQL connection
    │   ├── cache/                   Redis connections and cache keys
    │   ├── queue/                   job queues and processors
    │   ├── middleware/              login checks, rate limits, error handling
    │   ├── modules/                 one folder per feature
    │   │   ├── auth/ platform/ public/ cooperatives/
    │   │   ├── members/ invitations/ roles/ me/
    │   │   ├── savings/ loans/ shares/ dividends/
    │   │   └── dashboard/ reports/ audit/ documents/ exports/ health/
    │   ├── lib/                     shared helpers
    │   └── openapi/                 API documentation generator
    └── tests/                       automated tests
```

Inside a feature folder, `*.routes.ts` defines the URLs and input rules, and `*.service.ts`
holds the logic and database queries.

---

## 5. The Docker files explained

### `backend/Dockerfile` and `frontend/Dockerfile`: build our own images
Each has several **stages** (the website's has no `prod-deps`):

| Stage | Purpose |
|---|---|
| `base` | Node 24 on Alpine Linux |
| `deps` | Installs all npm packages |
| `build` | Compiles TypeScript to JavaScript |
| `prod-deps` | Installs only the packages needed to run |
| `runtime` | Small final **production** image, runs as a non-root user |
| `dev` | **Development** image, runs TypeScript directly and reloads on changes |

`edge` (nginx), `postgres`, `redis` and `mailpit` use ready-made images, so they need no Dockerfile.

### `docker-compose.yml`: describes the whole system
Useful keywords:

| Keyword | Meaning |
|---|---|
| `services` | The containers |
| `ports: ["4000:4000"]` | `your machine : inside the container` |
| `volumes` | Storage that survives, or a folder shared with your machine |
| `env_file: .env` | Gives the settings to the container |
| `depends_on` | Start order: databases healthy → `migrate` finishes → `api` and `worker` |
| `healthcheck` | How Docker knows a service is ready |
| `restart: unless-stopped` | Restart automatically after a crash or reboot |
| `profiles: ["backup"]` | Only started when asked (production turns it on) |

### `docker-compose.override.yml`: development extras
Compose **merges it automatically** when you type `docker compose ...`. It:
- uses the `dev` image,
- shares `backend/src` and `frontend/src` with the containers, so code edits apply without rebuilding,
- opens the database and Redis ports to your machine,
- adds `mailpit`,
- loads **demo data**.

---

## 6. First-time setup

1. Install and **open Docker Desktop**. Wait until it says it is running.
2. Check it works:
   ```powershell
   docker --version
   docker compose version
   docker info
   ```
3. Create your settings file (**skip this if `.env` already exists**, or you will overwrite
   your passwords):
   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   notepad .env
   ```
4. Build and start everything:
   ```powershell
   docker compose up -d --build
   ```
   `up` = create and start. `-d` = run in the background. `--build` = rebuild our image.
   The first run downloads images and takes a few minutes.
5. Check it:
   ```powershell
   docker compose ps -a
   Invoke-RestMethod http://localhost:4000/health/ready | ConvertTo-Json -Depth 5
   ```
6. Open in your browser:
   - The website: http://localhost:5173
   - API documentation: http://localhost:4000/api/docs
   - Email inbox: http://localhost:8025

---

## 7. Daily commands

| I want to... | Command |
|---|---|
| Start everything | `docker compose up -d` |
| Stop, keeping containers | `docker compose stop` |
| Start them again | `docker compose start` |
| Stop and remove containers (**data is kept**) | `docker compose down` |
| See status | `docker compose ps -a` |
| Restart the API and worker | `docker compose restart api worker` |
| Restart one service | `docker compose restart postgres` |
| Rebuild and start | `docker compose up -d --build` |
| Rebuild from zero, ignoring cache | `docker compose build --no-cache` then `docker compose up -d` |
| Open a terminal inside the API | `docker compose exec api sh` (type `exit` to leave) |
| Run one command inside the API | `docker compose exec api node --version` |
| See processes | `docker compose top` |
| See CPU and memory use | `docker stats --no-stream` |
| See the final merged configuration | `docker compose config` (**shows passwords**) |

`exec` runs inside a container that is **already running**. `run` starts a **new** one.

---

## 8. Logs and debugging

```powershell
docker compose logs                      # everything
docker compose logs api                  # one service
docker compose logs api worker           # several
docker compose logs -f api               # follow live (Ctrl+C stops watching, not the app)
docker compose logs --tail 50 api        # last 50 lines
docker compose logs --since 10m worker   # last 10 minutes
docker compose logs migrate              # did the database setup work?
docker compose logs api | Select-String "ERROR"
```

Every API response has a request id in its headers. Search the logs for it to find that
request:
```powershell
docker compose logs api | Select-String "PASTE-REQUEST-ID"
```

Health checks:
```powershell
Invoke-RestMethod http://localhost:4000/health/live                         # is the process up?
Invoke-RestMethod http://localhost:4000/health/ready | ConvertTo-Json -Depth 5   # database and Redis too?
docker inspect --format "{{.State.Health.Status}}" memberfund-postgres-1
```

---

## 9. Checking the database (PostgreSQL)

### Open the database prompt
```powershell
docker compose exec postgres psql -U memberfund -d memberfund
```

Inside `psql`:

| Type | Does |
|---|---|
| `\dt` | List tables |
| `\d savings_transactions` | Show one table's columns, indexes and rules |
| `\l` | List databases |
| `\du` | List database users |
| `\x` | Toggle one-column-per-line output (good for wide rows) |
| `\q` | Quit |

SQL statements end with `;`. If the screen shows `(END)` or `--More--`, press `q`.

### Run one query without opening the prompt
```powershell
docker compose exec postgres psql -U memberfund -d memberfund -c "SELECT name, status FROM cooperatives;"
```

### What data do I have?

Paste these inside `psql`.

```sql
-- All tables with their approximate row counts
SELECT relname AS table_name, n_live_tup AS approx_rows
FROM pg_stat_user_tables ORDER BY n_live_tup DESC;

-- Exact count for one table
SELECT count(*) FROM savings_transactions;

-- Database size
SELECT pg_size_pretty(pg_database_size('memberfund'));

-- Cooperatives
SELECT name, status, created_at FROM cooperatives ORDER BY created_at;

-- Users
SELECT full_name, email, status, is_platform_admin FROM users ORDER BY full_name;

-- Members with their role, savings and shares
SELECT c.name AS cooperative, u.full_name, u.email, r.name AS role, m.status,
       a.balance_minor AS savings, m.share_count
FROM memberships m
JOIN users u ON u.id = m.user_id
JOIN cooperatives c ON c.id = m.cooperative_id
JOIN roles r ON r.id = m.role_id
LEFT JOIN savings_accounts a ON a.membership_id = m.id
ORDER BY c.name, m.member_number;

-- Total savings per cooperative
SELECT c.name, sum(a.balance_minor) AS total_savings
FROM savings_accounts a JOIN cooperatives c ON c.id = a.cooperative_id
GROUP BY c.name;

-- Latest savings transactions
SELECT reference, type, amount_minor, balance_after_minor, txn_date, status
FROM savings_transactions ORDER BY created_at DESC LIMIT 20;

-- Latest loans
SELECT reference, status, principal_minor, outstanding_minor, next_due_date
FROM loans ORDER BY created_at DESC LIMIT 20;

-- Who did what (audit log)
SELECT created_at, actor_label, action, resource_type
FROM audit_logs ORDER BY created_at DESC LIMIT 20;

-- Export and import jobs
SELECT type, status, error, created_at FROM file_jobs ORDER BY created_at DESC LIMIT 20;

-- Which migrations have been applied
SELECT * FROM drizzle.__drizzle_migrations ORDER BY id;
```

Money columns end in `_minor` and are whole numbers. RWF has no decimals, so `50000` means
50,000 RWF. References are stored as numbers: `9060` appears in the app as `TX-9060`.

> **Look, don't edit.** Changing balances or transactions by hand with SQL breaks the rule that
> a balance equals the sum of its history. Make changes through the API.

### Connect with a visual tool (pgAdmin, DBeaver, TablePlus)

| Field | Value |
|---|---|
| Host | `localhost` |
| Port | `5432` |
| Database | `memberfund` |
| User | `memberfund` |
| Password | `POSTGRES_PASSWORD` from `.env` |

Show that password:
```powershell
Get-Content .env | Select-String "^POSTGRES_PASSWORD"
```

---

## 10. Checking Redis

There are **two** Redis servers with different jobs. Inside their containers `redis-cli` logs in
by itself, so no password is needed in these commands.

### redis-cache
```powershell
docker compose exec redis-cache redis-cli ping          # PONG
docker compose exec redis-cache redis-cli dbsize        # number of keys
docker compose exec redis-cache redis-cli --scan        # list keys
docker compose exec redis-cache redis-cli --scan --pattern "coop:*"
docker compose exec redis-cache redis-cli ttl public:stats   # seconds left
docker compose exec redis-cache redis-cli get public:stats   # read a value
docker compose exec redis-cache redis-cli info memory
docker compose exec redis-cache redis-cli monitor       # live traffic, Ctrl+C to stop
```

What the keys mean:

| Key starts with | Holds |
|---|---|
| `coop:{id}:v:{area}` | Version number. Bumped when that area changes |
| `coop:{id}:dash:...`, `coop:{id}:report:...` | Cached dashboards and reports |
| `coop:{id}:me:...`, `coop:{id}:member:...` | Cached member screens |
| `perm:...` | A member's cached permissions |
| `public:...` | Landing page figures and plans |
| `rl:...` | Rate-limit counters |
| `idem:...` | Protects against saving the same payment twice |
| `div:preview:...` | A dividend preview waiting to be confirmed |

Empty the cache:
```powershell
docker compose exec redis-cache redis-cli flushdb
```
Your data stays safe in PostgreSQL. It also resets rate limits (useful if you locked yourself
out while testing) and forgets the duplicate-payment protection, so don't do this on a live
system while people are using it.

### redis-queue
```powershell
docker compose exec redis-queue redis-cli ping
docker compose exec redis-queue redis-cli --scan --pattern "bull:*"
```

> **Never run `flushdb` on `redis-queue`.** It deletes jobs that haven't run yet.

---

## 11. Background jobs and email

There are four queues: `email`, `files` (exports and imports), `dividends` and `scheduled`.

```powershell
# Jobs waiting, finished and failed (replace "email" with another queue name)
docker compose exec redis-queue redis-cli llen  bull:email:wait
docker compose exec redis-queue redis-cli zcard bull:email:completed
docker compose exec redis-queue redis-cli zcard bull:email:failed

# What the worker is doing
docker compose logs -f worker
```

Scheduled automatically by the worker:

| Job | When | Does |
|---|---|---|
| `loans-overdue` | every hour at :15 | Marks late loan payments and applies penalties |
| `dividends-requeue` | every 15 minutes | Retries a dividend payout that got stuck |
| `reconcile-ledger` | 01:30 | Checks balances match the transaction history |
| `cleanup` | 02:00 | Deletes expired tokens and export files |

(Container clocks use UTC.)

**Email:** nothing is sent to real people in development. Every message appears at
http://localhost:8025. Use it to copy verification, invitation and password-reset links.

### Sending real email with Gmail

1. On the Gmail account, turn on **2-Step Verification**, then create an **App Password** at
   https://myaccount.google.com/apppasswords. Your normal Gmail password will not work.
2. In `.env` replace the Mailpit lines with:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=your.address@gmail.com
   SMTP_PASSWORD=the16letterapppassword
   MAIL_FROM="MemberFund <your.address@gmail.com>"
   ```
   Gmail always sends from the signed-in address, so use it in `MAIL_FROM`. Gmail allows about
   500 messages a day.
3. Apply and test:
   ```powershell
   docker compose up -d
   docker compose exec worker npm run mail:check -- you@example.com
   ```
   In production mode use `docker compose exec worker node dist/scripts/check-mail.js you@example.com`.
   `OK` twice means Gmail accepted the login and the message. `535` / `EAUTH` means a wrong
   App Password or user.

---

## 12. Calling the API

Easiest: open http://localhost:4000/api/docs.

All addresses start with `http://localhost:4000/api/v1`. From PowerShell:

```powershell
# 1. Log in
$body = @{ email = "jean-bosco@coop.rw"; password = "Demo1234!" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/v1/auth/login -ContentType "application/json" -Body $body
$headers = @{ Authorization = "Bearer $($login.data.accessToken)" }

# 2. Call anything with the token
(Invoke-RestMethod -Uri http://localhost:4000/api/v1/coop/savings/summary -Headers $headers).data
(Invoke-RestMethod -Uri http://localhost:4000/api/v1/coop/members -Headers $headers).data | Format-Table memberNumber, fullName, savings
```

The token lasts 15 minutes. Log in again when you get `401`.

| Demo user | Role |
|---|---|
| `jean-bosco@coop.rw` | Admin |
| `eric@coop.rw` | Secretary |
| `aline@coop.rw` | Member |
| `claudette@twigire.rw` | Admin of a second cooperative |
| `platform@memberfund.local` | Platform super admin |

Passwords are `DEMO_PASSWORD` and, for the platform admin, `PLATFORM_ADMIN_PASSWORD` in `.env`.

The website calls the API on its own address (`localhost:5173/api`), through `edge`. If you run
the frontend outside Docker with `npm run dev`, its address must be in `CORS_ORIGINS` in `.env`.

---

## 13. Changing code, packages, settings and tables

| You changed | Do this |
|---|---|
| A file in `frontend/src/` | Nothing, the website reloads. New frontend package: `docker compose up -d --build web` |
| A file in `backend/src/` | Nothing, it reloads. If the change doesn't show: `docker compose restart api worker` |
| `.env` | `docker compose up -d` (`restart` does **not** re-read `.env`) |
| A `package.json` (new package) | `docker compose up -d --build` |
| A `Dockerfile` | `docker compose up -d --build` |
| `docker-compose*.yml` | `docker compose up -d` |
| `infra/edge/*.conf` | `docker compose restart edge` |
| Table definitions in `backend/src/db/schema/` | See below |

**Changing tables:**
```powershell
cd backend
npm install                       # once, on your machine
npm run db:generate               # writes a new SQL file in src/db/migrations
docker compose run --rm migrate   # applies it
cd ..
docker compose restart api worker
```

**Tests** (from the `backend` folder) run on your machine, not in the containers (needs Node 24+ and `npm install`):
```powershell
npm test                    # fast, no Docker needed
npm run test:integration    # starts temporary Postgres and Redis containers itself
npm run typecheck
npm run lint
```

---

## 14. Files, backup and restore

### Volumes
```powershell
docker volume ls --filter name=memberfund
docker volume inspect memberfund_pgdata
```

| Volume | Contains |
|---|---|
| `memberfund_pgdata` | The database |
| `memberfund_redisqueue` | Waiting jobs |
| `memberfund_storage` | Uploaded pictures, export and import files |

### Copy uploaded and exported files to your machine
```powershell
docker compose exec api ls -R /app/storage
docker compose cp api:/app/storage ./storage-copy
```

### Back up the database
Write the dump inside the container, then copy it out. (Don't use `>` in PowerShell for this:
it corrupts binary files.)
```powershell
docker compose exec postgres pg_dump -U memberfund -d memberfund -Fc -f /tmp/memberfund.dump
docker compose cp postgres:/tmp/memberfund.dump ./memberfund.dump
```
The dump contains personal data. Keep it private.

### Check a backup without touching your real data
```powershell
docker compose cp ./memberfund.dump postgres:/tmp/memberfund.dump
docker compose exec postgres createdb -U memberfund restore_check
docker compose exec postgres pg_restore -U memberfund -d restore_check /tmp/memberfund.dump
docker compose exec postgres psql -U memberfund -d restore_check -c "SELECT count(*) FROM users;"
docker compose exec postgres dropdb -U memberfund restore_check
```

### Restore over the real database
**This replaces everything in the current database.** Back it up first.
```powershell
docker compose stop api worker
docker compose cp ./memberfund.dump postgres:/tmp/memberfund.dump
docker compose exec postgres dropdb -U memberfund --force memberfund
docker compose exec postgres createdb -U memberfund memberfund
docker compose exec postgres pg_restore -U memberfund -d memberfund /tmp/memberfund.dump
docker compose exec redis-cache redis-cli flushdb
docker compose start api worker
```

---

## 15. Production mode

Putting MemberFund on a server is described step by step in [DEPLOY.md](DEPLOY.md). In short,
naming the files with `-f` **skips the development override** and adds `docker-compose.prod.yml`:
no demo data, no Mailpit, no open database or API ports, compiled code, memory limits, and the
daily backup. Only `edge` is reachable, on `127.0.0.1`.

To try production on your own computer without touching your development data, use another
project name (`-p`), then remove it:
```powershell
$env:EDGE_PORT = "18080"
docker compose -p mftry -f docker-compose.yml -f docker-compose.prod.yml up -d --build
node scripts/smoke.mjs http://127.0.0.1:18080
docker compose -p mftry -f docker-compose.yml -f docker-compose.prod.yml down -v   # removes only the trial
Remove-Item Env:EDGE_PORT
```
It uses your development `.env`, so email goes to the (absent) Mailpit and fails; that is expected.

The development setup opens the database and Redis ports. Use it only on your own computer.

---

## 16. Cleaning up and starting over

| Command | Removes | Data lost? |
|---|---|---|
| `docker compose down` | Containers and network | No |
| `docker compose down -v` | Containers, network **and volumes** | **Yes: database, jobs, files** |
| `docker compose down --rmi local` | Also the images built here | No |
| `docker image prune` | Unused, unnamed images | No |
| `docker builder prune` | Build cache | No (next build is slower) |

**Fresh demo data:**
```powershell
docker compose down -v
docker compose up -d --build
```

See disk use:
```powershell
docker system df
docker images
docker ps -a
```

> Be careful with `docker system prune --volumes` and `docker volume prune`. They affect
> **all your Docker projects**, not only this one.

---

## 17. Troubleshooting

| Problem | Cause and fix |
|---|---|
| `failed to connect to the docker API` / `error during connect` | Docker Desktop isn't running. Open it and wait |
| `no configuration file provided` | You're in the wrong folder. `cd D:\digitalcoperative-main` |
| `port is already allocated` (often 5432) | Another program uses it. Find it: `Get-NetTCPConnection -LocalPort 5432`. Stop it, or change the left number in `docker-compose.override.yml`, e.g. `"5433:5432"` |
| `api` keeps restarting | `docker compose logs --tail 50 api`. Usually a missing or invalid value in `.env` |
| `migrate` shows `Exited (1)` | `docker compose logs migrate` |
| `password authentication failed` after editing `POSTGRES_PASSWORD` | PostgreSQL only reads it when the volume is first created. Put the old password back, or start over with `docker compose down -v` (erases data) |
| Code change has no effect | `docker compose restart api worker` |
| `Cannot find package ...` after adding a package | `docker compose up -d --build` |
| `429 Too Many Requests` while testing | Rate limit. Wait, or flush `redis-cache` (section 10) |
| Login fails after several wrong tries | The account is locked for a short time. Wait |
| No email arrives | Look at http://localhost:8025, then `docker compose logs worker` |
| Export stays `queued` | The worker is down. `docker compose ps -a`, then `docker compose logs worker` |
| Disk is full | `docker system df`, then `docker builder prune` |

When unsure, collect this:
```powershell
docker compose ps -a
docker compose logs --tail 100 api worker migrate
```

---

## 18. Cheat sheet

```powershell
cd D:\digitalcoperative-main

docker compose up -d                 # start
docker compose ps -a                 # status
docker compose logs -f api worker    # watch logs
docker compose restart api worker    # restart the app
docker compose up -d --build         # after package or Dockerfile changes
docker compose down                  # stop (keeps data)

docker compose exec postgres psql -U memberfund -d memberfund    # database
docker compose exec api sh                                       # terminal in the API

Invoke-RestMethod http://localhost:4000/health/ready | ConvertTo-Json -Depth 5
Start-Process http://localhost:5173             # the website
Start-Process http://localhost:4000/api/docs    # API docs
node scripts/smoke.mjs                          # quick check of everything
Start-Process http://localhost:8025             # emails
```
