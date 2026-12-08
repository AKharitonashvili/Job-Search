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

Before starting the API, replace both JWT placeholder secrets in `.env` with
different private random values (see Environment variables below). Startup rejects
missing, short, or placeholder secrets. Existing local secrets are preserved.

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

| Variable             | Purpose                                                      | Local example                                                                 |
| -------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `DATABASE_URL`       | Prisma PostgreSQL connection string                          | `postgresql://jobsearch:jobsearch_dev@localhost:5432/jobsearch?schema=public` |
| `API_PORT`           | API listen port                                              | `3000`                                                                        |
| `WEB_ORIGIN`         | Allowed browser origin for API CORS                          | `http://localhost:4200`                                                       |
| `JWT_ACCESS_SECRET`  | Access-token signing secret (at least 32 random characters)  | Set a private random value                                                    |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret (at least 32 random characters) | Set a different private random value                                          |

Generate local secrets in PowerShell with:

```powershell
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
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

## Frontend configuration

### Authentication

Open `/register` to create a **job seeker** or **employer** account, then use
`/login` and `/account`. Registration creates the corresponding profile with the
provided name. Signed-in users can open **Account → Edit your profile** (`/profile`).
Job seekers can edit their name, location, skills, experience, portfolio, and LinkedIn URL.
Employers can edit their hiring contact name and create company profiles. Creating a company
also creates its owner membership. Only its owners can edit company information;
other company members can view it. Public company pages use `/companies/:id`.
Employer job management remains a later feature.

Profile API endpoints (bearer authentication except the public company lookup):

- `GET /api/me/profile` and `PATCH /api/me/profile`: the signed-in user's private profile.
- `GET /api/me/companies`: the employer's memberships and company profiles.
- `POST /api/companies`: create a company as an employer and become its owner.
- `PATCH /api/companies/:id`: owner-only editing; unavailable or unowned companies return 404.
- `GET /api/companies/:id`: public name, description, location, and website; no member data.

PATCH requests preserve omitted fields; use `null` or an empty string to clear optional text
and URLs, and `[]` to clear skills. Names must contain 1–100 characters. Skills allow up to
30 items of 1–50 characters each; location allows 120 characters and descriptions/experience
allow 5,000. Links must use HTTP(S); LinkedIn URLs must belong to `linkedin.com`.
Unknown fields, including user IDs, roles, and memberships, are rejected.
The existing Prisma schema supports these fields, so this feature needs no new migration.
Run the API and web test targets to check validation, ownership, and profile HTTP state.
The demo employer in the seed has no usable login password; create a new account.

| Endpoint                  | Behavior                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `POST /api/auth/register` | `{ name, email, password, role }`, with role `JOB_SEEKER` or `EMPLOYER`; returns 201 and signs in |
| `POST /api/auth/login`    | `{ email, password }`; returns access token and safe user identity                                |
| `POST /api/auth/refresh`  | Rotates the HttpOnly refresh cookie and returns a new access token                                |
| `POST /api/auth/logout`   | Revokes the cookie's session and clears the cookie; returns 204                                   |
| `GET /api/auth/me`        | Requires an access bearer token; returns the current account identity                             |

Emails are normalized to lowercase. Passwords require at least 12 characters and
at most 72 UTF-8 bytes and are hashed with bcrypt (cost 12). Admin registration is
not exposed. API routes require authentication by default; public health and job
GET endpoints use `@Public()`. Use `@Roles("EMPLOYER")` or the other system roles
to restrict future handlers; API authorization always uses the current database
account status and role. Frontend route guards are only a navigation convenience.

Access JWTs expire after 15 minutes and stay in browser memory. Refresh tokens
last 30 days, rotate on use, and are stored only as keyed hashes in PostgreSQL.
Revoked rows are retained to detect reuse; reusing a revoked refresh token revokes
all active sessions for that account. Logout immediately invalidates the session's
access token too. Angular restores the cookie session on reload, coalesces concurrent
refresh requests, and retries API calls once after a 401. Tokens are not put in
localStorage, sessionStorage, or URLs.

All auth responses use `Cache-Control: no-store`. Auth requests are limited to 60
per IP per 15 minutes using an in-process limiter. Mutating auth requests must have
`Content-Type: application/json` and `Origin` exactly matching `WEB_ORIGIN`,
including requests from command-line clients. Origin validation also protects the
cookie-backed endpoints from CSRF. Request logs exclude credentials and tokens.

Cookies default to HttpOnly, SameSite=Lax, and path `/api/auth`; they are always
Secure in production. Prefer serving the API through `/api` on the frontend origin.
For a cross-site API, set `AUTH_COOKIE_SAME_SITE=none` and serve over HTTPS with
`AUTH_COOKIE_SECURE=true`; browser third-party cookie policies may still block this
deployment layout. `WEB_ORIGIN` must be the exact frontend origin. The in-process
rate limiter needs a shared store and trusted-proxy configuration when deploying
multiple instances behind a proxy.

For an existing checkout, run `npm.cmd install`, `npm.cmd run db:generate`, and
`npm.cmd run db:deploy`, then restart `npm.cmd run dev`. The additive migration
adds `refresh_tokens.revoked_at` without removing existing data. Authentication
checks run in both apps' Nx test targets and therefore in the affected-project PR
workflow. Unit tests use mocked persistence and HTTP; they require no live database.

### Pull request CI

`.github/workflows/pr-tests.yml` runs when a pull request is opened, updated with
new commits, reopened, or marked ready for review. It compares the PR merge commit
against the base commit and uses `nx affected -t test` to select applications:

- Changes under `apps/api` run API tests.
- Changes under `apps/web` run web tests.
- Shared dependencies/configuration and workflow changes test both apps.
- Prisma changes test both apps. Documentation-only changes can select no apps.

Both test targets run a blank Node smoke test placeholder plus the existing focused
checks. They do not need a database or repository secrets. CI generates the Prisma
client using a dummy connection URL. Superseded runs on the same PR are cancelled.

Run `npm.cmd exec nx -- run-many -t test -p api web` locally, or
`npm.cmd exec nx -- affected -t test --base=origin/main --head=HEAD` to test changes
against the main branch. This workflow covers PR checks; deployment is not configured.

#### Require CI before merging and delete merged branches

The workflow publishes a stable **PR checks** check. It fails if the affected-test
job fails, is cancelled, or is skipped. Documentation-only PRs pass when Nx finds
no affected applications. A workflow file alone cannot prevent merging; enable
the following GitHub repository settings with an administrator account:

1. Open [Settings → Branches](https://github.com/AKharitonashvili/Job-Search/settings/branches)
   and create or edit the protection rule for `main`.
2. Enable **Require a pull request before merging**, **Require status checks to
   pass before merging**, and **Require branches to be up to date before merging**.
3. Select **PR checks** as a required check, using GitHub Actions as the source.
   Run the updated workflow on a PR once if the check is not listed yet.
4. Enable **Do not allow bypassing the above settings** so administrators must
   also wait for CI. Save the rule.
5. Open [Settings → General](https://github.com/AKharitonashvili/Job-Search/settings)
   and enable **Automatically delete head branches** under Pull Requests.

Automatic deletion applies to eligible merged head branches; protected branches
are retained. Fork branches follow the fork repository's deletion setting and permissions.
These are remote GitHub settings and are not applied by checking out this repository.

### Job details

Select a job title to open `/jobs/:id`. Search query parameters travel with the
link, so **Back to results** restores the filters and page. The details page shows
the full description, requirements, company information, location, salary, and dates.

`GET /api/jobs/:id` returns a public job with its company name and description.
Missing, unpublished, and expired listings return HTTP 404. Private author and
company membership data are excluded. Frontend errors include a retry action for
temporary failures and a separate unavailable-job message for HTTP 404.

For deployment, configure the frontend host to serve `index.html` for Angular
routes such as `/jobs/:id` so direct links and reloads work. Keep `/api` routed to
the backend. Run `npm.cmd exec nx -- test api` for the job-details checks.

### Git hooks

Husky installs the pre-commit hook automatically during `npm install` / `npm ci`.
Run `npm.cmd run prepare` once if dependencies were installed before the hook was added.
The hook runs lint-staged: Prettier formats staged source/documentation files,
and ESLint fixes and checks staged TypeScript and JavaScript files using the shared root configs.
Fixes are included in the commit; remaining lint errors block it.
lint-staged preserves unstaged changes and restores its backup if a task fails.
Run `npm.cmd run precommit` to run the same checks manually on staged files.

`npm.cmd run lint` checks workspace source, tests, Prisma scripts, shared libraries,
and JavaScript configuration files. Source files use `import`/`export`;
`require()` imports are rejected by ESLint. Generated output under `dist`, `tmp`,
and the Prisma client directory is excluded. PR checks run this lint command too.

ESLint enforces class ordering: private fields, protected fields, public fields,
constructor, public methods, protected methods, then private methods. Field order
within each visibility group preserves initialization dependencies; alphabetical
sorting is not required. Class members, including constructors, require explicit
`public`, `protected`, or `private` visibility.

The shared rules also enforce grouped/sorted imports and exports, unused import
cleanup, `import type`, readonly private fields where possible, strict equality,
and braces around conditional/loop bodies. Type-aware rules reject unhandled or
misused promises and awaiting non-promises. `tsconfig.eslint.json` includes app
source, test files, shared libraries, and Prisma scripts for these checks.

Angular files use the recommended Angular rules plus signals and OnPush checks.
External HTML and inline component templates receive recommended accessibility
checks. Pre-commit lints staged HTML too, then formats the result. Run
`npm.cmd run lint -- --fix` to apply supported automatic fixes; promise handling
and other behavioral fixes still require review.

The jobs signal store owns loaded jobs and search state. Applying a search writes
`keyword`, `location`, `workplace`, `employment`, `experience`, `minSalary`, and
`maxSalary` to URL query parameters. Reloading, sharing the URL, and browser
Back/Forward restore the filters and `page`. Filters run in PostgreSQL across all
published, non-expired jobs, with 20 results per page. Applying or clearing filters
resets the page. The response total counts matching jobs across all pages.

`GET /api/jobs` accepts `keyword`, `location`, `workplace`, `employment`,
`experience`, `minSalary`, `maxSalary`, `page` (default 1), and `limit` (default 20,
maximum 50). Keyword searches title, description, requirements, and company name;
location searches city/location and country. Text matching is case insensitive.
Enum filters use the schema values such as `REMOTE`, `FULL_TIME`, and `MID`.
Salary bounds are non-negative integers and match overlapping advertised ranges:
the advertised maximum must meet the requested minimum, and the advertised minimum
must not exceed the requested maximum. Missing salary bounds do not match that
bound. Amounts use the listing's currency; currency conversion is not performed.
Invalid filters return HTTP 400 with a validation message. Page ordering is newest
first, with job ID used to break ties.

Example: `/api/jobs?keyword=Angular&workplace=HYBRID&page=1&limit=20`.
Run `npm.cmd exec nx -- test api` for backend query validation/filter checks.

`npm.cmd run dev` uses `apps/web/src/environments/environment.development.ts`
for the local API base URL. Production builds use `environment.ts`, defaulting to
`/api` on the deployment origin. Configure a reverse proxy for that path or set
`apiBaseUrl` to your deployed API URL before building. Do not put secrets in frontend configuration.

All frontend styles use SCSS. Nx application/component generators default to SCSS.
Tailwind v4 uses the root `.postcssrc.json` and shared `config/tailwind/theme.scss`;
new frontend apps should `@use` that theme from their global SCSS entry point.
The theme scans `apps` and `libs`. Root `prettier.config.mjs` and
`eslint.config.mjs` apply across the workspace; future apps should inherit these
without copying them. Shared config files are included in Nx cache inputs.

Frontend checks:

```powershell
npm.cmd exec nx -- build web
npm.cmd exec nx -- lint web
npm.cmd exec nx -- test web
```

## MVP build order

1. Nx workspace, local PostgreSQL, Prisma, and configuration.
2. Authentication, candidate/employer profiles, and server-side authorization.
3. Employer job management and public search with page-based pagination (maximum 50 results per page).
4. Applications, candidate history and withdrawal, employer review and status updates.
5. Sample data, moderation polish, and deployment.

The application uniqueness rule is one application per candidate per job. Employers can manage only their own or company-managed listings and applications; candidates can see or withdraw only their own applications. UI visibility is not a substitute for API authorization.
