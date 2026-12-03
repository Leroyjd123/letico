# lectio — Project Progress Log

**Version:** 1.8
**Last Updated:** 2026-12-03

---

> ## STANDING INSTRUCTION — READ THIS FIRST
>
> **Every agent (human or AI) who makes changes to this project MUST:**
>
> 1. Read this file at the start of work to understand current state.
> 2. Add an entry to the relevant phase section below when a task is completed.
> 3. Update the **Current Status** block at the top of this file.
> 4. Mark the "Next Step" when handing off or pausing work.
> 5. Record your agent name clearly in each entry.
>
> Format for completed entries:
>
> ```text
> - [x] Task description — Agent: <AgentName>, Date: YYYY-MM-DD
> ```
>
> Format for in-progress tasks:
>
> ```text
> - [ ] Task description — Agent: <AgentName>, Date started: YYYY-MM-DD
> ```

---

## Current Status

| Field | Value |
| --- | --- |
| **Active Phase** | Phase 7 — Polish & Hardening |
| **Last Completed Phase** | Phase 7 — Polish & Hardening |
| **Last Updated By** | Claude (Claude Code) |
| **Last Updated On** | 2026-12-03 |
| **Next Step** | Apply migration 003 in Supabase, schedule `archive_inactive_guests('90 days')`, then start the redesign |

---

## Phase 1 — Foundation

**Goal:** Monorepo runs, schema migrated, Bible data seeded, API serves books/chapters/verses, frontend renders with correct tokens.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | Turborepo + pnpm monorepo scaffold | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `packages/types`: shared interfaces + CSS design tokens | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `packages/tsconfig`: base + nextjs configs | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | Supabase migration `001_initial_schema.sql` (books, chapters, verses, plans, plan_days, verse_reads, users) | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | KJV Bible seed: 66 books, 1,189 chapters, 31,102 verses with `global_order` | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | 3 reading plans + 365 plan_days seeded (proportional algorithm) | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | NestJS `BibleModule`: service, controller, types, unit tests | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | NestJS `AppModule`, `main.ts`, `SupabaseProvider` | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | Next.js root layout, `globals.css`, CSS token injection via `:root` | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | UI primitives: `Text`, `Button`, `ProgressBar` components | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `verseRange` utility + 22 unit tests | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `jwLink` utility + 60 unit tests | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | Frontend API client (`lib/api.ts`), React Query client config | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `.env.example` with all required variables documented | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | All documentation files created (00_INDEX through 11_IMPLEMENTATION_PLAN) | Claude Sonnet 4.6 | 2026-03-29 |

**Commit:** `f16c1ce` — 62 files, 14,173 insertions. 49 tests passing.

---

## Phase 2 — Reading & Progress

**Goal:** User can see today's passage, open it in jw.org, mark it read, and see progress update.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | `AuthModule`: `AuthGuard` (Bearer JWT + X-Guest-Token), `@CurrentUser()` decorator | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `POST /auth/guest` endpoint — guest token provisioning | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `PlanModule`: `GET /plan/today`, `GET /plan/:planId/day/:dayNumber` with UTC day arithmetic | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `ProgressModule`: `POST /progress/verses` (batch upsert, `ignoreDuplicates: true`) | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `ProgressModule`: `GET /progress/continue`, `GET /progress/summary`, `GET /progress/reads` | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `ReadPageClient`: full reading screen with guest provisioning + React Query data flow | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `TodayCard`: day label, progress bar, mark-day-complete button, success state | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `ChapterGrid`: 4-column bento grid with asymmetric reflection card | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `ChapterTile`: tap/long-press (600ms), read/partial/unread/locked states | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `VerseSelectorModal`: dual-thumb range slider, 6-col verse dot grid | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `OpenInJWButton`: native anchor to jw.org deep link | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `ContinuePill`: fixed floating pill with continue position or finished state | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `useVerseRead`: optimistic mutation hook with IndexedDB offline queue | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `useContinueReading`: React Query wrapper, 30s stale time | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `useAuthContext`: resolves bearer session or localStorage guest token | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `offlineQueue`: IndexedDB-backed pending reads queue | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | 20 API unit tests passing (bible, plan, progress services) | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `README.md` created | Claude Sonnet 4.6 | 2026-03-29 |

**Commit:** `84be457` — 29 files, 2,735 insertions. 20 API tests passing.

---

## Phase 3 — Plan View & Continue Reading

**Goal:** Users can scroll across all 365 plan days, tap any day, and continue reading from their exact position.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | `GET /auth/me` — resolves userId → `{ id, planId }`, defaults to 1-year plan | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `GET /plan/:planId/days/summary` — completion % for all 365 days, 20-concurrent-call batching via `count_verses_read_in_range` RPC | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `PlanDaySummaryDto` added to `plan.types.ts` | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | Route ordering fix: `days/summary` placed before `day/:dayNumber` | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `/plan` page — 365-day scrollable list, auto-scrolls to today on mount | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `PlanDayRow` component — 44px min-height, today highlight, no locked states (rule R2) | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | `usePlanDay` hook — React Query wrapper for single-day fetch | Claude Sonnet 4.6 | 2026-03-29 |
| [x] | 2 new `getContinuePosition` specs; all 22 API tests passing | Claude Sonnet 4.6 | 2026-03-29 |

**Commit:** `c6c51a4` — 10 files, 612 insertions. 22 API tests passing.

---

## Phase 4 — Guest Mode & Offline

**Goal:** App works fully without login. Progress preserved locally and syncs when possible.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | `POST /auth/guest` creates guest user row in Supabase `users` table (verified — done in Phase 2) | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `hooks/useAuth.ts` — auto-provisions guest on first mount; no button click required | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `components/providers/AuthProvider.tsx` — React context; all pages use `useAuthContext()` from here | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `app/layout.tsx` — `AuthProvider` wraps all children | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | All progress endpoints confirmed working for guest users via `X-Guest-Token` header | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `lib/offlineQueue.ts` upgraded — v2 schema, `enqueueVerseReads`, `getPendingReads`, `markSynced`, `clearSynced` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `hooks/useOfflineQueue.ts` — online/offline detection, chunked flush (≤500), 3-retry exponential backoff | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `hooks/useVerseRead.ts` — enqueue-first, API-if-online, `markSynced` on success; optimistic update always fires | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | Queue hard cap: 10,000 unsynced items; permanently-failed banner in `ReadPageClient` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `components/reader/GuestBackupNudge.tsx` — one-per-session sign-in prompt after ≥ 10 chapters | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `ReadPageClient.tsx` updated — new auth context, nudge, offline failure banner, no manual provisioning | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `PlanPageClient.tsx` updated — uses `useAuthContext()` from `AuthProvider` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `apps/api/src/auth/auth.service.spec.ts` — 5 tests for `createGuest`; 27 API tests passing total | Claude Sonnet 4.6 | 2026-03-30 |

**Commit:** `8c6fb17` — 15 files, 1,306 insertions. 27 API tests passing.

---

## Phase 5 — Auth & Migration

**Goal:** Users sign in with email OTP; guest progress migrates to their account.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | `sendOtp` + `verifyOtp` + `migrateGuest` in `auth.service.ts` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `POST /auth/otp/send`, `POST /auth/otp/verify`, `POST /auth/migrate` routes in `auth.controller.ts` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `packages/types` — `refreshToken` added to `OtpVerifyResult` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `/login` page — 2-step OTP form; `supabase.auth.setSession` → migrate guest → clear token → `/read` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `/settings` page — signed-in email, sign-in link for guests, sign-out button | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `useRealtimeSync` hook — Realtime INSERT subscription, query cache update + progress invalidation | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `BottomNav` component — read / plan / settings; hidden on /login | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `AuthProvider` wires `useRealtimeSync`; `layout.tsx` adds `BottomNav` + `body paddingBottom` | Claude Sonnet 4.6 | 2026-03-30 |
| [x] | `auth.service.spec.ts` extended — 15 new tests (sendOtp, verifyOtp, migrateGuest); 37 total passing | Claude Sonnet 4.6 | 2026-03-30 |

**Commit:** `ec8dc6e` — 14 files, 1,131 insertions. 37 API tests passing.

---

## Phase 6 — Analytics

**Goal:** Calm, honest reading stats. No gamification.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | `getProgressSummary` — streak calculation (UTC calendar days, server-side) | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `getProgressSummary` — ahead/behind verses vs plan range | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `GET /progress/daily-counts?days=N` endpoint + `getDailyCounts` service method | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `DailyCountDto` in `progress.types.ts`; `DailyCount` interface in `@lectio/types` | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `getDailyCounts()` in `apps/web/lib/api.ts` | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `statCardBg` token added to `packages/types/src/tokens.ts` | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `StatusCard` component — neutral ahead/behind language, returns null when no plan | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `StatCard` component — label + large value display | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `ProgressGraph` component — 7-day SVG line chart, day-of-week labels | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `AnalyticsPageClient` — auth context, two React Query fetches, loading skeleton, empty state | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `/analytics` page with metadata | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | `BottomNav` updated — analytics tab (`⊠`) added between plan and settings | Claude Sonnet 4.6 | 2026-04-01 |
| [x] | 19 new tests: `getProgressSummary` (completionPct, streak, ahead/behind) + `getDailyCounts` — 56 API tests passing total | Claude Sonnet 4.6 | 2026-04-01 |

**Commit:** _(see git log)_

---

## Phase 7 — Polish & Hardening

**Goal:** Accessible, documented, production-ready.

| Status | Task | Agent | Date |
| --- | --- | --- | --- |
| [x] | Dark/sepia theme tokens in `globals.css` + `useTheme` hook (reads localStorage, sets `data-theme`) | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Anti-flicker inline `<script>` in `<head>` to apply theme before first paint | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `UsersModule`: `PATCH /users/me` — partial update of `plan_id` / `plan_start_date` | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `GET /plan/list` — public endpoint returning all plans with totalDays | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `POST /progress/reset` — archive-then-delete, non-atomic abort-on-failure | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `GET /progress/export` — full verse_reads dump as JSON | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Shared types: `PlanListItem`, `UpdateUserResult`, `ResetProgressResult`, `ExportProgressResult`, `MeResult` | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Frontend API wrappers: `listPlans`, `updateUser`, `resetProgress`, `exportProgress`, `getMe` | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Full settings page: account (sign in/out), reading (plan selector + start date), appearance (theme toggle), data (reset + export) | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `NetworkBanner` component — fixed-position online/offline banner | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `EmptyState` component — presentational with title, description, action slot | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `RetryButton` component — wraps button with retrying state | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `VerseSelectorModal` a11y: Escape key, focus trap, `sheetRef` + `tabIndex` | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | `ChapterTile` a11y: `Alt+Enter` keyboard trigger for long-press | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Storybook 8 config (`@storybook/nextjs`) + 14 component stories | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Hardening pass: non-interactive lint setup, theme attr cleanup, theme-aware nav/modal styling, start-date nudge safeguards, verse selector exit lifecycle, focused UI regression tests | Codex | 2026-04-07 |
| [x] | Playwright config + 6 E2E journey specs (guest, verse selector, day complete, offline, OTP, read-ahead) | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Unit tests: `UsersService.updateUser` — 6 tests | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Unit tests: `ProgressService.resetProgress` — 4 tests | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Unit tests: `ProgressService.exportProgress` — 3 tests | Claude Sonnet 4.6 | 2026-04-02 |
| [x] | Unit tests: `PlanService.listPlans` — 6 tests | Claude Sonnet 4.6 | 2026-04-02 |

**75 API tests passing total.**

---

## Issues, Discussions & Fixes

> This section logs problems raised, decisions debated, and fixes applied — with the agent responsible.
>
> **Every agent must append here when a bug is found, a design decision is changed, or a non-obvious fix is made.**

---

### [ISSUE-004] Deep review — data loss, session leak and broken reading flow

- **Raised by:** Claude (Claude Code), at the request of the project owner
- **Date:** 2026-11-10
- **Problems found and fixed:**
  - **API ran as the last signed-in user.** `verifyOtp` was called on the shared service-role Supabase client; supabase-js stored the session in memory and used that user's JWT for every later query. OTP now uses a throwaway client (`SupabaseProvider.createAuthClient`).
  - **1,000-row cap caused data loss.** Reset archived only the first 1,000 reads and then deleted all of them; guest migration copied at most 1,000. Continue-reading, streak, daily counts and export were silently truncated. Replaced by transactional SQL functions in `002_integrity_and_performance.sql`; export paginates.
  - **Read screen didn't know the day's chapters.** It showed "start chapter + 8", so "mark day complete" marked chapters outside the day and multi-book days lost the second book. Plan-day responses now include every chapter, its verse ids and read state.
  - **Optimistic updates wrote to a cache key nothing read; offline taps failed** because verse ids were fetched over the network first. Now updates the plan-day query directly; verse ids ship with the day.
  - **`?day=N` ignored**, so the plan list couldn't open other days. Honoured, plus previous/next navigation.
  - **Security:** RLS on `archived_verse_reads`; helper functions restricted to `service_role`; DTO validation on auth endpoints; rate limiting; bounded `daily-counts`.
  - **UTC everywhere:** "today", streak and daily counts now follow the reader's `X-Timezone`.
  - **Also:** undo (tap a read chapter / `POST /progress/verses/unmark`), offline `readAt`, poison-queue handling, guest token kept until migration succeeds (auto-retry), realtime publication, keyboard-operable tiles, continue pill no longer hidden under the nav, start-date onboarding, empty/duplicate plans removed, web production build fixed.
- **Tests:** SQL functions run against real Postgres (`pnpm --filter @lectio/api db:test`); API and web unit tests rewritten around behaviour; E2E specs updated to the current UI.
- **Not done (follow-up):** migrate inline styles to CSS modules and the full DESIGN.md pass; NWT vs KJV versification differences (e.g. verses NWT omits); a PWA/service worker so the app opens offline after a reload.
- **Status:** Fixed on branch `claude/youthful-maxwell-xd5um0`

---

### [ISSUE-005] Second deep review — fonts, data safety, stuck screens, speed

- **Raised by:** Claude (Claude Code), at the request of the project owner
- **Date:** 2026-12-03
- **Problems found and fixed** (no new components; existing `EmptyState`, `RetryButton`, `Text` etc. reused):
  - **Brand fonts never loaded.** The `--font-*` tokens on `:root` overrode the next/font variables, so every heading used the system font. Tokens now leave fonts to next/font (Storybook opts in).
  - **Contrast below WCAG AA** for muted text (2.4–3.1:1) and read-tile ticks in dark mode. Muted, secondary and success colours raised to ≥ 4.5:1 in all three themes.
  - **A tap could be lost** when IndexedDB failed (Safari drops it in the background). The queue falls back to memory, stores quick taps in order in one transaction, is tagged per account (`belongsTo`), syncs one tab at a time (Web Locks), and unsynced changes are re-applied over every fetched day so a reload never shows stale state.
  - **Crash with site storage blocked**, **"loading…" forever after an unexpected sign-out**, and **endless skeletons** on read/plan/journey when a request failed: storage access guarded everywhere, a fresh guest is provisioned when the session ends, every screen shows a retry, and `?day=999` says the day isn't in the plan. Queries retry only transient errors.
  - **"1 day behind" every morning.** The summary now returns `aheadBehindDays` from real plan-day lengths, with today's reading open all day.
  - **Start date saved on every keystroke** (0002-…, 0020-…). Draft, short pause, believable year only.
  - **Round trips:** CORS preflights cached 2 h, JWTs checked with `getClaims` and remembered ≤ 1 min, default plan and plan length cached 5 min, `/plan/day` lookups in parallel.
  - **Migration 003:** `safe_tz` (offsets such as `+05:30` were read backwards by Postgres; unknown zones caused 500s), write RLS policies dropped (only the API writes), archived reads cascade on user delete, `archive_inactive_guests(interval)`; the app starts a fresh guest when its token is archived (a failed lookup is now a 500, not a 401).
  - **Also:** day labels across books read as a range (`1 john 5 – jude 1`), the 7-day graph no longer scales its text with the screen width, stat cards fit on 320 px phones, the verse picker locks page scroll and returns focus, sign-in accepts 6–10 digit codes with a "send a new code" button, sign-out reports failures, dead code removed (`verseRange`, web Bible wrappers, `GET /progress/reads`), docs 04/05 and README updated.
- **Tests:** API 74, web 48 (the 32 `verseRange` tests went with the dead code), SQL tests include 003 and run it twice; checked in a browser against a production build.
- **Not done (follow-up):** an `app/error.tsx` boundary (left out because no new components were wanted in this pass); the API still keeps its own copies of response types instead of importing `@lectio/types`; the redesign itself.
- **Status:** Fixed on branch `claude/youthful-maxwell-xd5um0`

---

### [DISCUSSION-003] Core product philosophy — no gamification, no pressure

- **Raised by:** Leroy Joice Dsouza (human, project owner)
- **Date:** 2026-03-29
- **Context:** Existing Bible reading apps either enforce day-based streaks that punish users for missing days, or have no structure at all. The project needed a clear non-negotiable stance.
- **Decision:** Seven product rules (R1–R7) written into the PRD. All future features, designs, and code are held against them. Key rules: no "mark day complete" as the only path, no forced reading order, no badges/streaks/celebration animations, no pressure language, progress is passive (surfaces data, never instructs), `verse_reads` is the only source of truth, reading always happens in jw.org.
- **Action taken by:** Claude Sonnet 4.6 — encoded rules into `01_PRD.md` and `11_IMPLEMENTATION_PLAN.md`; referenced in every component spec and test.
- **Status:** Standing policy — applies to all phases.

---

### [DISCUSSION-004] `verse_reads` as sole source of truth — no derived state in DB

- **Raised by:** Leroy Joice Dsouza (human, project owner) / Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** Early design considered caching completion % and streak values to avoid recomputing on every request.
- **Decision:** Never store derived state. Completion %, streak, ahead/behind, and continue position are always computed at query time from `verse_reads`. The only table that records reading activity is `verse_reads`. This also means the schema never gets into an inconsistent state (e.g. a cached "50% done" flag that doesn't match the actual rows).
- **Action taken by:** Claude Sonnet 4.6 — enforced in DB schema (`04_DATABASE_SCHEMA.md`), `progress.service.ts`, and noted as architectural principle #2 in `11_IMPLEMENTATION_PLAN.md`.
- **Status:** Invariant — never violate.

---

### [DISCUSSION-005] `global_order` kept internal — never exposed in API responses

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** `global_order` is a sequential integer across all 31,102 Bible verses (Genesis 1:1 = 1, Revelation 22:21 = 31,102). It enables efficient SQL range queries like `BETWEEN x AND y` across book and chapter boundaries. However, exposing it in the API would create a leaky abstraction — callers would depend on an internal ordering detail.
- **Decision:** `global_order` is selected in DB queries where needed for sorting/range math, but always stripped in mapper functions (`toVerseDto`) before returning the response. No API endpoint ever returns `global_order`.
- **Action taken by:** Claude Sonnet 4.6 — enforced in `bible.service.ts` and noted as architectural principle #4 in `11_IMPLEMENTATION_PLAN.md`.
- **Status:** Invariant — never violate.

---

### [DISCUSSION-006] CSS custom properties only — no Tailwind, no hardcoded hex

- **Raised by:** Leroy Joice Dsouza (human, project owner)
- **Date:** 2026-03-29
- **Context:** Standard React projects lean on Tailwind or inline hex colours. For Lectio the design system needed to be consistent and theme-switchable (light/dark/sepia planned in Phase 7).
- **Decision:** All colours, spacing, typography, border radius, and shadows are defined as CSS custom properties in `packages/types/src/tokens.ts` and injected into `:root` via `buildCssTokenString()` in the root layout. No hardcoded hex anywhere in components. No Tailwind.
- **Action taken by:** Claude Sonnet 4.6 — implemented tokens in `packages/types/src/tokens.ts`, wired into `apps/web/app/layout.tsx`.
- **Status:** Standing rule — applies to all UI components.

---

### [DISCUSSION-007] `noUncheckedIndexedAccess` enabled in TypeScript config

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** Array access like `arr[0]` in TypeScript normally types the result as `T`, not `T | undefined`, which can hide runtime crashes on empty arrays.
- **Decision:** Enable `noUncheckedIndexedAccess: true` in the base tsconfig. This means every array/record access returns `T | undefined` and forces explicit checks. Noted as an intentional gotcha in `11_IMPLEMENTATION_PLAN.md` — the rule must never be disabled even though it generates more verbose code.
- **Action taken by:** Claude Sonnet 4.6 — set in `packages/tsconfig/base.json`.
- **Status:** Applies to entire monorepo. Side effect: caused ISSUE-002 and ISSUE-003 below.

---

### [DISCUSSION-008] Plan seed algorithm — chapter-boundary rule for plan_day ranges

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** Dividing 31,102 verses into 365 days is not a clean 85.2 verses/day. Splitting a plan_day mid-chapter would create a poor reading experience and make the continue-reading calculation ambiguous.
- **Decision:** Plan_day boundaries must always fall on chapter ends. The seed script uses a greedy algorithm: accumulate chapters day by day targeting ~85 verses per day, only advancing to the next day at a chapter boundary. This means some days are longer and some shorter, but no chapter is split across days.
- **Action taken by:** Claude Sonnet 4.6 — implemented in `apps/api/src/bible/seed/seed.ts`.
- **Status:** Applies to all plan types (1yr, 2yr, chronological).

---

### [DISCUSSION-009] LEFT JOIN pattern for continue-reading — rejected NOT IN subquery

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** Finding the first unread verse requires identifying verses with no `verse_reads` row for the current user. Two approaches considered: a `NOT IN` subquery vs a `LEFT JOIN ... WHERE vr.id IS NULL`.
- **Decision:** Use LEFT JOIN. The `NOT IN` approach performs poorly on large tables and has a well-known correctness bug when the subquery returns NULLs (`NOT IN` with any NULL returns no rows). LEFT JOIN is both correct and efficient.
- **Action taken by:** Claude Sonnet 4.6 — implemented in `progress.service.ts` `getContinuePosition`.
- **Status:** Fixed pattern — do not change to NOT IN.

---

### [DISCUSSION-010] Batch endpoint for 365-day plan summary — one round-trip vs lazy loading

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** The `/plan` page needs a completion percentage for each of 365 rows. Lazy loading per row would fire up to 365 API calls as the user scrolls.
- **Decision:** Build `GET /plan/:planId/days/summary` that batches `count_verses_read_in_range` RPC calls with a concurrency limit of 20 simultaneous calls. A single Postgres lateral join was considered but rejected due to complexity of parameterising 365 range pairs in one query.
- **Action taken by:** Claude Sonnet 4.6 — implemented in `plan.service.ts` `getAllDaysSummary`.
- **Status:** Done in Phase 3, commit `c6c51a4`.

---

### [DISCUSSION-011] Long-press — Pointer Events API over separate Mouse/Touch events

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** Long-press (600ms hold) is required for the verse selector modal on `ChapterTile`. Using `onMouseDown`/`onTouchStart` separately would require duplicated logic and could fire both on touch devices.
- **Decision:** Use the unified Pointer Events API (`onPointerDown`, `onPointerUp`, `onPointerLeave`, `onPointerCancel`). A 600ms timer starts on `onPointerDown`; if `onPointerUp` fires before 600ms it is a tap; if the timer fires first it is a long-press. Also set `user-select: none` and `touch-action: manipulation` to prevent text selection and double-tap zoom on mobile.
- **Action taken by:** Claude Sonnet 4.6 — implemented in `ChapterTile.tsx`.
- **Status:** Done in Phase 2.

---

### [DISCUSSION-012] Guest mode before auth — no sign-up required

- **Raised by:** Leroy Joice Dsouza (human, project owner)
- **Date:** 2026-03-29
- **Context:** Requiring account creation before reading creates friction that conflicts with the "no pressure" ethos of the product.
- **Decision:** First visit auto-generates a UUID guest token via `POST /auth/guest`, creates a row in the `users` table, and stores the token in `localStorage`. All progress endpoints work for guest users via `X-Guest-Token` header. When the user optionally signs up later (Phase 5), their `verse_reads` are migrated from the guest user to the authenticated account.
- **Action taken by:** Claude Sonnet 4.6 — `POST /auth/guest` and `AuthGuard` implemented in Phase 2; guest migration scaffolded in Phase 5 spec.
- **Status:** Guest auth done (Phase 2). Migration deferred to Phase 5.

---

### [DISCUSSION-013] jw.org deep-link URL format locked as a single constant

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Context:** The jw.org URL format could be inlined in multiple places, making it hard to update if jw.org changes their URL structure.
- **Decision:** Define one constant `JW_LINK_BASE_URL` in `lib/jwLink.ts`. All link construction goes through `buildJwLink(usfmCode, chapterNumber)`. Unknown USFM codes throw a descriptive error rather than silently producing a broken URL. Format: `https://www.jw.org/finder?wtlocale=E&bible={BB}{CCC}&pub=nwt` where BB = 2-digit book sort_order, CCC = 3-digit chapter number.
- **Action taken by:** Claude Sonnet 4.6 — implemented in `apps/web/lib/jwLink.ts`, verified with 60 tests.
- **Status:** Done in Phase 1.

---

### [ISSUE-001] Route ordering conflict — `days/summary` shadowed by `day/:dayNumber`

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-29
- **Phase:** 3
- **Problem:** `GET /plan/:planId/days/summary` was being matched by the `day/:dayNumber` parameterised route because NestJS resolves routes in declaration order. Requests to `/days/summary` were hitting the wrong handler with `dayNumber = "summary"`.
- **Fix:** Moved `days/summary` route registration above `day/:dayNumber` in `plan.controller.ts`.
- **File:** [apps/api/src/plan/plan.controller.ts](apps/api/src/plan/plan.controller.ts)
- **Status:** Fixed in commit `c6c51a4`

---

### [ISSUE-002] TypeScript strict cast — Supabase nested join return type

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-30
- **Phase:** 3
- **Problem:** `plan.service.ts` cast a Supabase query result directly to a typed object (`data as { number: number; chapters: { ... } }`). TypeScript strict mode (`noUncheckedIndexedAccess`) rejected the direct cast because the Supabase client types the return as `unknown` for nested joins.
- **Fix:** Changed to `data as unknown as { ... }` with an ESLint suppression comment.
- **File:** [apps/api/src/plan/plan.service.ts](apps/api/src/plan/plan.service.ts) line ~213
- **Status:** Fixed locally, uncommitted

---

### [ISSUE-003] TypeScript strict cast — Supabase query chain type narrowing

- **Raised by:** Claude Sonnet 4.6
- **Date:** 2026-03-30
- **Phase:** 2
- **Problem:** `progress.service.ts` used `ReturnType<typeof db.from>` as a cast for the query chain when conditionally appending a `.not()` filter. The Supabase client's builder type narrows after each call, making that cast incorrect after chaining.
- **Fix:** Changed both casts to `query as any` with ESLint suppression comments.
- **File:** [apps/api/src/progress/progress.service.ts](apps/api/src/progress/progress.service.ts) lines ~136–140
- **Status:** Fixed locally, uncommitted

---

### [DISCUSSION-001] Progress log & agent attribution document

- **Raised by:** Leroy Joice Dsouza (human, project owner)
- **Date:** 2026-03-30
- **Context:** No single document tracked who did what, what issues were raised, or what the next step was across sessions. This made handoffs between agents/sessions unclear.
- **Decision:** Create `12_PROGRESS_LOG.md` as the canonical live changelog. Every agent must read and update it at the start and end of each work session.
- **Action taken by:** Claude Sonnet 4.6 — created this document, added it to `00_INDEX.md` and project memory.
- **Status:** Done 2026-03-30

---

### [DISCUSSION-002] README clarity — setup and run instructions insufficient

- **Raised by:** Leroy Joice Dsouza (human, project owner)
- **Date:** 2026-03-30
- **Context:** The README did not explain how to create the Supabase project, where to find credentials, how to create the required `count_verses_read_in_range` RPC, or what to expect when first running the app.
- **Decision:** Rewrite README with explicit step-by-step setup, RPC SQL block, seed verification, startup verification checklist, and troubleshooting section.
- **Action taken by:** Claude Sonnet 4.6 — rewrote `README.md`.
- **Status:** Done 2026-03-30

---

## Agent Registry

| Agent Name | Type | Notes |
| --- | --- | --- |
| Claude Sonnet 4.6 | AI (Anthropic) | Primary builder, Phases 1–3 |
| Leroy Joice Dsouza | Human | Project owner, reviewer |

_Add new agents here when they first contribute to the project._

---

## Version History

| Version | Date | Changed By | Notes |
| --- | --- | --- | --- |
| 1.0 | 2026-03-30 | Claude Sonnet 4.6 | Initial document created; Phases 1–3 backfilled |
| 1.1 | 2026-03-30 | Claude Sonnet 4.6 | Added ISSUE-001–003, DISCUSSION-001–002 |
| 1.2 | 2026-03-30 | Claude Sonnet 4.6 | Added DISCUSSION-003–013 (all March 29 architectural decisions) |
| 1.3 | 2026-03-30 | Claude Sonnet 4.6 | Phase 4 complete — guest auto-provisioning, offline queue, nudge, 27 tests passing |
| 1.4 | 2026-03-30 | Claude Sonnet 4.6 | Phase 5 complete — OTP sign-in, guest migration, Realtime, BottomNav, 37 tests passing |
| 1.5 | 2026-04-01 | Claude Sonnet 4.6 | Phase 6 complete — analytics screen, streak, ahead/behind, ProgressGraph, BottomNav analytics tab, 56 tests passing |
| 1.6 | 2026-04-02 | Claude Sonnet 4.6 | Phase 7 complete — theme system, settings page, error state components, a11y fixes, Storybook 8, Playwright E2E, 75 API tests passing |
| 1.7 | 2026-11-10 | Claude (Claude Code) | ISSUE-004 — deep review fixes: data loss, session leak, reading flow, security, time zones |
| 1.8 | 2026-12-03 | Claude (Claude Code) | ISSUE-005 — second review: fonts, contrast, reading-change safety, stuck screens, ahead/behind, speed, migration 003 |
