# lectio — environment & deployment guide

**Version:** 1.0  
**Last Updated:** 2026-03-28

---

## 1. prerequisites

| tool | version | install |
|---|---|---|
| Node.js | ≥ 20.0.0 | `nvm install 20` |
| pnpm | ≥ 9.0.0 | `npm i -g pnpm@9` |
| Supabase CLI | latest | `npm i -g supabase` |
| Git | any | — |

---

## 2. local setup

```bash
# 1. clone
git clone https://github.com/your-org/lectio.git
cd lectio

# 2. install all dependencies (all workspaces)
pnpm install

# 3. copy environment variables
cp .env.example .env
# fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

# 4. run database migration
pnpm db:migrate

# 5. seed Bible data (66 books, all verses)
pnpm db:seed

# 6. verify seed (must print "✓ 31,102 verses seeded")
pnpm db:verify

# 7. start all services
pnpm dev
# web → http://localhost:3000
# api → http://localhost:4000
```

---

## 3. environment variables

### apps/web (.env.local)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# optional: the app calls /api on its own origin, proxied to localhost:4000 in dev
# NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
```

### apps/api (.env)

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
FRONTEND_URL=http://localhost:3000
PORT=4000
NODE_ENV=development
```

**security rules:**
- `SUPABASE_SERVICE_ROLE_KEY` must never appear in any frontend file, build output, or client-side bundle
- `NEXT_PUBLIC_*` variables are exposed to the browser by design — only put public-safe values there
- Never commit `.env` files — `.gitignore` must include `.env` and `.env.local`

---

## 4. supabase setup

### create project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Choose a region close to your users
3. Copy: Project URL, anon key, service role key → paste into `.env` files

### run migrations

```bash
# link to your supabase project
supabase link --project-ref your-project-ref

# push all migrations
supabase db push
```

### enable realtime

In Supabase dashboard:
- Table Editor → `verse_reads` → Enable Realtime

### email OTP config

In Supabase dashboard:
- Authentication → Settings → Email Auth → Enable "Email OTP"
- Set OTP expiry to 300 seconds (5 minutes)
- Authentication → Emails → Magic Link template: include `{{ .Token }}` so the email carries the code lectio asks for (the default template only has a link)
- Authentication → URL Configuration → Site URL: the app's Vercel domain once it is deployed
- For real users, set up custom SMTP (Authentication → Emails → SMTP settings): Supabase's built-in sender allows only a few emails an hour

---

## 5. database migrations

Migrations live in `apps/api/supabase/migrations/`. Naming convention: `NNN_description.sql`.

```bash
# create a new migration
supabase migration new add_archived_verse_reads

# apply pending migrations
supabase db push

# reset to clean state (dev only — DESTROYS ALL DATA)
supabase db reset
```

**rules:**
- Never modify an existing migration file that has been applied to any environment
- New changes always go in a new migration file
- Migrations are run in sequential order by filename prefix (001, 002, etc.)

---

## 6. running storybook

```bash
cd apps/web
pnpm storybook
# opens at http://localhost:6006
```

---

## 7. running tests

```bash
# all unit tests
pnpm test

# with coverage
pnpm test --coverage

# watch mode
pnpm test --watch

# e2e (requires apps running + test Supabase project)
pnpm e2e
```

---

## 8. production deployment

### web and api — one vercel project

`vercel.json` at the repo root deploys both apps as services of one Vercel project, on one domain:

| service | folder | public path |
|---|---|---|
| `api` (NestJS) | `apps/api` | `/api/*` — the API's own routes already start with `/api` |
| `web` (Next.js) | `apps/web` | everything else |

The browser calls the API at `/api` on the same domain, so there is no CORS and no API URL to configure. Neither service calls the other from the server, so there are no bindings.

1. Import the GitHub repo into Vercel as one project. Leave the root directory as the repo root; `vercel.json` sets each service's folder and framework.
2. Add these environment variables in the Vercel dashboard (Production and Preview):
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (api; the service role key is secret)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (web; read at build time)
3. Leave these unset on Vercel: `NEXT_PUBLIC_API_BASE_URL` (the app uses `/api`), `TRUST_PROXY` (defaults to 1 on Vercel), `PORT`, `FRONTEND_URL`.
4. Run `vercel dev` from the repo root to run both services together locally with the same routing.

`pnpm dev` still works without Vercel: the web app proxies `/api` to the API on `localhost:4000` in development (set `API_DEV_ORIGIN` to change it).

### database — supabase

1. Run migrations on production: `supabase db push --project-ref prod-ref`
2. Run seed on first deploy: with the root `.env` pointing at the production project, `pnpm --filter @lectio/api db:seed`
3. Enable Realtime on `verse_reads` in production dashboard
4. Keep a free project from pausing: add the `SUPABASE_URL` and `SUPABASE_ANON_KEY` repository secrets. `.github/workflows/keep-supabase-awake.yml` then reads one row twice a week. A project that has already paused must be restored once from the dashboard.

---

## 9. ci/cd (github actions)

```yaml
# .github/workflows/ci.yml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install
      - run: pnpm build
      - run: pnpm test --coverage
      - run: pnpm lint
```

---

## 10. version history

| version | date | notes |
|---|---|---|
| 1.0 | 2026-03-28 | Initial draft |
| 1.1 | 2026-12-03 | Deploy web and api as services of one Vercel project; keep Supabase awake |
