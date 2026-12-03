# Job-Search

A job board for job seekers and employers, built as an Nx monorepo with Angular, NestJS, PostgreSQL, and Prisma.

## Features planned

- Public job search with keyword, location, job type, experience, workplace, and salary filters.
- Job seeker and employer accounts, profiles, and role-based permissions enforced by the API.
- Employer job management and applicant review; candidate applications, status tracking, and withdrawal.
- Company and individual employer profiles. Resume uploads are intentionally deferred.

## Technology

- Node.js 24 LTS and npm
- Nx monorepo: `apps/web` (Angular), `apps/api` (NestJS), `libs/shared-types`
- PostgreSQL 17 in Docker for local development; Neon PostgreSQL for the hosted demo
- Prisma ORM
- Cloudflare Pages (web) and Render (API) for the demo deployment

## Prerequisites (Windows)

Install these once on your computer:

1. **Node.js 24 LTS** (includes npm): <https://nodejs.org/en/download>. Use the Windows installer and leave “Add to PATH” enabled.
2. **Git for Windows**: <https://git-scm.com/download/win>.
3. **Docker Desktop**: <https://docs.docker.com/desktop/setup/install/windows-install/>. Use the WSL 2 backend when prompted, restart if requested, launch Docker Desktop, and wait until it reports that the engine is running. PostgreSQL runs in Docker, so a separate native PostgreSQL installation is not needed.

Open a new PowerShell terminal after installation and check:

```powershell
node --version
npm.cmd --version
git --version
docker --version
docker compose version
```

If PowerShell says scripts are disabled when you type `npm`, use `npm.cmd` as shown below. This avoids changing the machine-wide PowerShell execution policy.

## Install and run locally

Run these commands from the repository root (`Job-Search`):

```powershell
npm.cmd install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker info
docker compose up -d postgres
npm.cmd run db:generate
npm.cmd run db:migrate -- --name init
npm.cmd run db:seed
npm.cmd run dev
```

`docker info` must show server details before continuing. If it says it cannot connect to the Docker API/engine pipe, open Docker Desktop and wait for its engine to start. If Docker Desktop shows a hypervisor error, resolve that first; PostgreSQL cannot start until the engine is available. The `.env` copy is required before Prisma commands because Prisma reads `DATABASE_URL` from that file.

If a command reports an error, stop there and fix it before entering the next command. In PowerShell, enter each line separately; do not paste the `>>` continuation prompts shown by the shell.

The web app and API run as separate Nx targets. The terminal prints their local URLs. The API exposes `GET /api/health` and `GET /api/jobs?page=1&limit=20`. The jobs endpoint returns published, non-expired jobs from PostgreSQL with pagination metadata; the seed adds a demo Angular Engineer listing. Stop the apps with `Ctrl+C`; stop the database with:

```powershell
docker compose down
```

The API records each completed request in the `api_logs` table: endpoint (method and path), status code, a generic completed/failed message, and timestamp. Query strings, request bodies, and exception details are not stored.

To stop and remove the local database data as well (destructive):

```powershell
docker compose down -v
```

## Environment variables

Copy `.env.example` to `.env` for local development. Configure these values in the hosting provider for deployment; never commit `.env` or production secrets.

| Variable | Purpose | Local example |
|---|---|---|
| `DATABASE_URL` | Prisma PostgreSQL connection string | `postgresql://jobsearch:jobsearch_dev@localhost:5432/jobsearch?schema=public` |
| `API_PORT` | API listen port | `3000` |
| `WEB_ORIGIN` | Allowed browser origin for API CORS | `http://localhost:4200` |
| `JWT_ACCESS_SECRET` | Access-token signing secret (at least 32 random characters) | Set a private random value |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret (at least 32 random characters) | Set a different private random value |

Generate local secrets in PowerShell with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## Useful commands

```powershell
npm.cmd run dev             # Run Angular and NestJS
npm.cmd run build           # Build all applications
npm.cmd run lint            # Lint all projects
npm.cmd run test            # Run unit tests
npm.cmd run db:generate     # Generate Prisma Client
npm.cmd run db:migrate -- --name <migration-name> # Create/apply a local migration
npm.cmd run db:deploy       # Apply committed migrations in production
npm.cmd run db:seed         # Add local sample data
npm.cmd run db:studio       # Open Prisma Studio
```

## Deployment overview

1. Create a PostgreSQL database in Neon and set its pooled connection string as `DATABASE_URL` for the API. Use the direct connection string for migration commands if Neon supplies both.
2. Deploy the NestJS API to Render. Configure `DATABASE_URL`, `API_PORT` (set to Render’s provided port), `WEB_ORIGIN`, and strong independent JWT secrets. Run Prisma migrations as part of deployment before serving traffic.
3. Build and deploy the Angular app to Cloudflare Pages. Set the API base URL for the deployed Render service.
4. Set `WEB_ORIGIN` to the exact Cloudflare Pages site origin and verify the public jobs flow. Render free services may sleep when idle, so the first request after inactivity can be slow.

Do not store uploaded files on Render’s local filesystem. Resume uploads are outside this MVP; add private object storage and short-lived signed links if they are introduced later.

## MVP build order

1. Nx workspace, local PostgreSQL, Prisma, and configuration.
2. Authentication, candidate/employer profiles, and server-side authorization.
3. Employer job management and public search with page-based pagination (maximum 50 results per page).
4. Applications, candidate history and withdrawal, employer review and status updates.
5. Sample data, moderation polish, and deployment.

The application uniqueness rule is one application per candidate per job. Employers can manage only their own or company-managed listings and applications; candidates can see or withdraw only their own applications. UI visibility is not a substitute for API authorization.
